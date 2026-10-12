import type { NextRequest } from "next/server";
import { z } from "zod";
import { randomInt } from "node:crypto";
import { hostGame, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { error, json } from "@/lib/server/http";
import { loadInput, inputHash } from "@/lib/server/game-data";
type Context = { params: Promise<{ id: string }> };
const schema = z.object({ compiledId: z.string().uuid() });
export async function POST(request: NextRequest, context: Context) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const { id } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("invalid_request", "Select a compiled game.", 400);
  const rows = await db()`SELECT * FROM houselocked.compiled WHERE id=${parsed.data.compiledId} AND game_id=${id}`;
  if (!rows.length) return error("unknown_compile", "Compiled game not found.", 404);
  if (rows[0].input_hash !== inputHash(await loadInput(id))) return error("stale_compile", "Facts changed. Compile again before publishing.", 409);
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const code = Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join("");
  await db()`UPDATE houselocked.games SET compiled_id=${parsed.data.compiledId},join_code=${code},status='live' WHERE id=${id}`;
  return json({ joinCode: code, guestLink: `${request.nextUrl.origin}/play?code=${code}` });
}
