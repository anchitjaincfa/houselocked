import type { NextRequest } from "next/server";
import { hostGame, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { error, json } from "@/lib/server/http";
type Context = { params: Promise<{ id: string; sessionId: string }> };
export async function POST(request: NextRequest, context: Context) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const { id, sessionId } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  if (!/^[0-9a-f]{64}$/.test(sessionId)) return error("invalid_session", "Invalid team session.", 400);
  const rows = await db()`UPDATE houselocked.sessions SET attempts='{}'::jsonb,cooldowns='{}'::jsonb
    WHERE token_hash=${sessionId} AND game_id=${id} AND expires_at > now() RETURNING token_hash`;
  return rows.length ? json({ unblocked: true }) : error("unknown_session", "Team session not found.", 404);
}
