import type { NextRequest } from "next/server";
import { hostGame, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { error, json } from "@/lib/server/http";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: NextRequest, context: Context) {
  const { id } = await context.params;
  const game = await hostGame(request, id);
  if (!game) return error("forbidden", "Host link is invalid or expired.", 403);
  const photos = await db()`SELECT id,status,created_at FROM houselocked.photos WHERE game_id=${id} ORDER BY created_at`;
  const facts = await db()`SELECT id,room_id,room_name,kind,label,value,locator,confirmed,sensitive,off_limits,hazard,fixed,source,photo_id FROM houselocked.facts WHERE game_id=${id} ORDER BY room_name,label`;
  return json({ game: { id, title: game.title, status: game.status, joinCode: game.join_code, compiledId: game.compiled_id }, photos, facts });
}
export async function DELETE(request: NextRequest, context: Context) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const { id } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  // Blob deletion is performed first; retain the game record if any deletion fails.
  const { del, list } = await import("@vercel/blob");
  const photos = await db()`SELECT blob_url FROM houselocked.photos WHERE game_id=${id}`;
  for (const photo of photos) await del(photo.blob_url);
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: `games/${id}/`, cursor });
    if (page.blobs.length) await del(page.blobs.map(blob => blob.url));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  await db()`DELETE FROM houselocked.games WHERE id=${id}`;
  return json({ deleted: true, photosPurged: photos.length });
}
