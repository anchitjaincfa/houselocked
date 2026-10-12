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
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: `games/${game.id}/`, cursor });
      if (page.blobs.length) await del(page.blobs.map(blob => blob.url));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    await db()`DELETE FROM houselocked.games WHERE id=${game.id}`;
    gamesPurged++;
  }
  await db()`DELETE FROM houselocked.rate_limits WHERE window_start < now() - interval '2 days'`;
  return json({ photosPurged: expired.length, pendingPurged: pending.length, gamesPurged });
}
