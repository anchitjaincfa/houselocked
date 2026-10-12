import type { NextRequest } from "next/server";
import { hostGame, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { error, json } from "@/lib/server/http";
import { analyzePrivatePhoto, visionConfigured } from "@/lib/server/vision";
export const maxDuration = 60;
type Context = { params: Promise<{ id: string; photoId: string }> };
export async function POST(request: NextRequest, context: Context) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const { id, photoId } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  if (!visionConfigured()) return error("vision_unavailable", "Photo analysis is unavailable; enter facts manually.", 503);
  const photos = await db()`SELECT * FROM houselocked.photos WHERE id=${photoId} AND game_id=${id}`;
  if (!photos.length) return error("unknown_photo", "Photo not found.", 404);
  if (photos[0].status === "analyzed") return error("already_analyzed", "This photo was already analyzed.", 409);
  let result;
  try { result = await analyzePrivatePhoto(photos[0].blob_url); }
  catch { await db()`UPDATE houselocked.photos SET status='failed' WHERE id=${photoId}`; return error("analysis_failed", "Photo analysis failed; enter facts manually or retry.", 502); }
  const roomId = result.room.toLowerCase().replace(/[^a-z0-9]+/g,"-").slice(0,40) || "room";
  const facts = [];
  for (const item of result.objects) {
    const factId = crypto.randomUUID();
    await db()`INSERT INTO houselocked.facts (id,game_id,room_id,room_name,kind,label,value,locator,sensitive,hazard,fixed,source,photo_id)
      VALUES (${factId},${id},${roomId},${result.room},${item.kind},${item.label},${item.value},${item.locator},${item.sensitive},${item.hazard},${item.fixed},'vision',${photoId})`;
    facts.push({ id: factId, ...item, roomId, roomName: result.room, confirmed: false, source: "vision" });
  }
  await db()`UPDATE houselocked.photos SET status='analyzed' WHERE id=${photoId}`;
  return json({ room: result.room, facts, provenance: "AI suggestions; host confirmation required" });
}
