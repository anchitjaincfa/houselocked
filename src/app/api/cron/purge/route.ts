import type { NextRequest } from "next/server";
import { del, list } from "@vercel/blob";
import { db } from "@/lib/server/db";
import { error, json } from "@/lib/server/http";
export const maxDuration = 60;
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`)
    return error("forbidden", "Invalid cron authorization.", 403);
  const expired = await db()`SELECT p.id,p.blob_url FROM houselocked.photos p JOIN houselocked.games g ON g.id=p.game_id
    WHERE p.purge_after < now() OR g.delete_after < now() LIMIT 100`;
  for (const row of expired) {
    await del(row.blob_url);
    // Keep host-confirmed facts; the FK sets photo_id to NULL.
    await db()`DELETE FROM houselocked.photos WHERE id=${row.id}`;
  }
  const pending = await db()`SELECT pathname FROM houselocked.pending_uploads WHERE created_at < now() - interval '2 days' LIMIT 100`;
  for (const row of pending) {
    await del(row.pathname);
    await db()`DELETE FROM houselocked.pending_uploads WHERE pathname=${row.pathname}`;
  }
  // Never cascade-delete a game with photos still in the database. Also sweep any orphaned
  // Blob files under its prefix before removing the game record.
  const games = await db()`SELECT g.id FROM houselocked.games g WHERE g.delete_after < now()
    AND NOT EXISTS (SELECT 1 FROM houselocked.photos p WHERE p.game_id=g.id) LIMIT 20`;
  let gamesPurged = 0;
  for (const game of games) {
    await db().begin(async tx => {
      const locked = await tx`SELECT id FROM houselocked.games WHERE id=${game.id} FOR UPDATE`;
      if (!locked.length) return;
      await tx`INSERT INTO houselocked.deletion_jobs (game_id) VALUES (${game.id}) ON CONFLICT (game_id) DO NOTHING`;
      await tx`UPDATE houselocked.games SET status='deleting' WHERE id=${game.id}`;
    });
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: `games/${game.id}/`, cursor });
      if (page.blobs.length) await del(page.blobs.map(blob => blob.url));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    await db()`DELETE FROM houselocked.games WHERE id=${game.id}`;
    gamesPurged++;
  }
  // Revisit deleted-game prefixes for two days. A crashed upload can finish after
  // the initial sweep; its pending row may have been removed with the game.
  const jobs = await db()`SELECT game_id,created_at FROM houselocked.deletion_jobs ORDER BY created_at LIMIT 100`;
  let prefixesSwept = 0;
  for (const job of jobs) {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: `games/${job.game_id}/`, cursor });
      if (page.blobs.length) await del(page.blobs.map(blob => blob.url));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    prefixesSwept++;
    // Finish a host deletion whose request failed after marking the game.
    const removed = await db()`DELETE FROM houselocked.games WHERE id=${job.game_id} AND status='deleting' RETURNING id`;
    gamesPurged += removed.length;
    if (new Date(job.created_at).getTime() < Date.now() - 2 * 24 * 60 * 60 * 1000)
      await db()`DELETE FROM houselocked.deletion_jobs WHERE game_id=${job.game_id}`;
  }
  await db()`DELETE FROM houselocked.rate_limits WHERE window_start < now() - interval '2 days'`;
  return json({ photosPurged: expired.length, pendingPurged: pending.length, gamesPurged, prefixesSwept });
}
