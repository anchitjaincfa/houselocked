import type { NextRequest } from "next/server";
import { del, get } from "@vercel/blob";
import { hostGame, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { error, json } from "@/lib/server/http";
type Context = { params: Promise<{ id: string; photoId: string }> };
export async function GET(request: NextRequest, context: Context) {
  const { id, photoId } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  const rows = await db()`SELECT blob_url FROM houselocked.photos WHERE id=${photoId} AND game_id=${id}`;
  if (!rows.length) return error("unknown_photo", "Photo not found.", 404);
  const result = await get(rows[0].blob_url, { access: "private" });
  if (!result || result.statusCode !== 200) return error("unknown_photo", "Photo not found.", 404);
  return new Response(result.stream, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" } });
}
export async function DELETE(request: NextRequest, context: Context) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const { id, photoId } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  const rows = await db()`SELECT blob_url FROM houselocked.photos WHERE id=${photoId} AND game_id=${id}`;
  if (!rows.length) return error("unknown_photo", "Photo not found.", 404);
  await del(rows[0].blob_url);
  await db()`DELETE FROM houselocked.facts WHERE photo_id=${photoId} AND game_id=${id}`;
  await db()`DELETE FROM houselocked.photos WHERE id=${photoId} AND game_id=${id}`;
  return json({ deleted: true });
}
