import type { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { randomToken, sameOrigin, sha256 } from "@/lib/server/auth";
import { error, json } from "@/lib/server/http";
import { rateAllowed } from "@/lib/server/rate";
const schema = z.object({ code: z.string().min(6).max(12), nickname: z.string().min(1).max(30).default("Player") });
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("invalid_request", "Enter a join code.", 400);
  if (!(await rateAllowed(request, "join", 20, 5)))
    return error("rate_limited", "Too many join attempts. Try again in a few minutes.", 429);
  const rows = await db()`SELECT id,compiled_id FROM houselocked.games WHERE join_code=${parsed.data.code.trim().toUpperCase()} AND status='live' AND delete_after > now()`;
  if (!rows.length) return error("unknown_code", "Join code not found.", 404);
  const token = randomToken();
  await db()`INSERT INTO houselocked.sessions (token_hash,game_id,compiled_id,nickname)
    VALUES (${sha256(token)},${rows[0].id},${rows[0].compiled_id},${parsed.data.nickname})`;
  const response = json({ joined: true, gameId: rows[0].id });
  response.cookies.set("houselocked_guest", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/play", maxAge: 86400 });
  return response;
}
