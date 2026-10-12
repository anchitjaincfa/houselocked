import type { NextRequest } from "next/server";
import { put } from "@vercel/blob";
import sharp from "sharp";
import { hostGame, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { error, json } from "@/lib/server/http";
export const maxDuration = 30;
type Context = { params: Promise<{ id: string }> };
export async function POST(request: NextRequest, context: Context) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const { id } = await context.params;
  const game = await hostGame(request, id);
  if (!game) return error("forbidden", "Host link is invalid.", 403);
  if (!game.consent_at) return error("consent_required", "Confirm third-party photo processing before upload.", 422);
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || !file.type.startsWith("image/") || file.size > 4_000_000)
    return error("invalid_photo", "Upload a JPEG, PNG, or WebP image under 4 MB.", 400);
  const raw = Buffer.from(await file.arrayBuffer());
  let normalized: Buffer;
  try {
    const format = (await sharp(raw, { limitInputPixels: 25_000_000 }).metadata()).format;
    if (!format || !["jpeg", "png", "webp"].includes(format)) throw new Error("unsupported format");
    normalized = await sharp(raw, { limitInputPixels: 25_000_000 }).rotate().flatten({ background: "#ffffff" })
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
  }
  catch { return error("invalid_photo", "Could not read this image.", 400); }
  const photoId = crypto.randomUUID();
  const pathname = `games/${id}/${photoId}.jpg`;
  // Serialize reservation with deletion and other uploads on the game row.
  const reservation = await db().begin(async tx => {
    const games = await tx`SELECT status FROM houselocked.games WHERE id=${id} AND delete_after > now() FOR UPDATE`;
    if (!games.length || games[0].status === "deleting") return "deleting";
    const count = await tx`SELECT
      (SELECT count(*) FROM houselocked.photos WHERE game_id=${id}) +
      (SELECT count(*) FROM houselocked.pending_uploads WHERE game_id=${id}) AS n`;
    if (Number(count[0].n) >= 15) return "limit";
    await tx`INSERT INTO houselocked.pending_uploads (pathname,game_id) VALUES (${pathname},${id})`;
    return "ready";
  });
  if (reservation === "deleting") return error("game_unavailable", "This game is being deleted.", 409);
  if (reservation === "limit") return error("photo_limit", "A game can have at most 15 photos.", 422);
  const blob = await put(pathname, normalized, { access: "private", contentType: "image/jpeg", addRandomSuffix: false })
    .catch(async cause => {
      await db()`DELETE FROM houselocked.pending_uploads WHERE pathname=${pathname}`;
      throw cause;
    });
  try {
    // A deletion may start during put. Reject the late photo and clean its Blob.
    const stored = await db().begin(async tx => {
      const games = await tx`SELECT status FROM houselocked.games WHERE id=${id} FOR UPDATE`;
      if (!games.length || games[0].status === "deleting") return false;
      await tx`INSERT INTO houselocked.photos (id,game_id,blob_url) VALUES (${photoId},${id},${blob.url})`;
      await tx`DELETE FROM houselocked.pending_uploads WHERE pathname=${pathname}`;
      return true;
    });
    if (!stored) {
      const { del } = await import("@vercel/blob");
      await del(blob.url);
      return error("game_unavailable", "This game is being deleted.", 409);
    }
  }
  catch (cause) { const { del } = await import("@vercel/blob"); await del(blob.url); throw cause; }
  return json({ photoId, status: "uploaded", bytes: normalized.length, exifStripped: true }, 201);
}
export async function GET(request: NextRequest, context: Context) {
  const { id } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  const photos = await db()`SELECT id,status,created_at FROM houselocked.photos WHERE game_id=${id} ORDER BY created_at`;
  return json({ photos });
}
