import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { db } from "./db";
export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");
export const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
export function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return origin === request.nextUrl.origin;
}
export async function hostGame(request: NextRequest, id: string) {
  const token = request.headers.get("x-host-token");
  if (!token || token.length > 256) return null;
  const rows = await db()`SELECT * FROM houselocked.games WHERE id = ${id} AND delete_after > now()`;
  if (!rows.length) return null;
  const supplied = Buffer.from(sha256(token), "hex");
  const stored = Buffer.from(rows[0].host_hash, "hex");
  return stored.length === supplied.length && timingSafeEqual(stored, supplied) ? rows[0] : null;
}
export async function guestSession(request: NextRequest) {
  const token = request.cookies.get("houselocked_guest")?.value;
  if (!token) return null;
  const rows = await db()`SELECT s.* FROM houselocked.sessions s JOIN houselocked.games g ON g.id=s.game_id
    WHERE s.token_hash = ${sha256(token)} AND s.expires_at > now() AND g.status='live' AND g.compiled_id=s.compiled_id`;
  return rows[0] ?? null;
}
