import type { NextRequest } from "next/server";
import { del } from "@vercel/blob";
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
    await db()`DELETE FROM houselocked.facts WHERE photo_id=${row.id}`;
    await db()`DELETE FROM houselocked.photos WHERE id=${row.id}`;
  }
  const games = await db()`DELETE FROM houselocked.games WHERE delete_after < now() RETURNING id`;
  return json({ photosPurged: expired.length, gamesPurged: games.length });
}
