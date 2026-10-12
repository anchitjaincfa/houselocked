import { randomInt } from "node:crypto";
import type { NextRequest } from "next/server";
import { hostGame, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { error, json } from "@/lib/server/http";
type Context = { params: Promise<{ id: string }> };
export async function POST(request: NextRequest, context: Context) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const { id } = await context.params;
  const game = await hostGame(request,id);
  if (!game) return error("forbidden", "Host link is invalid.", 403);
  if (game.status !== "live") return error("not_live", "Publish the game first.", 409);
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const code = Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join("");
  const revokedSessions = await db().begin(async tx => {
    const removed = await tx`DELETE FROM houselocked.sessions WHERE game_id=${id} RETURNING token_hash`;
    await tx`UPDATE houselocked.games SET join_code=${code} WHERE id=${id}`;
    return removed.length;
  });
  return json({ joinCode: code, guestLink: `${request.nextUrl.origin}/play?code=${code}`, revokedSessions });
}
