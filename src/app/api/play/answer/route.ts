import type { NextRequest } from "next/server";
import { z } from "zod";
import { guestSession, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { parsePuzzles } from "@/lib/server/game-data";
import { normalizeAnswer } from "@/lib/game/compile";
import { error, json } from "@/lib/server/http";
const schema = z.object({ puzzleId: z.string().max(40), answer: z.string().max(100) });
function object<T>(value: T | string): T { return (typeof value === "string" ? JSON.parse(value) : value) as T; }
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const session = await guestSession(request);
  if (!session) return error("not_joined", "Join a game first.", 401);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("invalid_request", "Enter an answer.", 400);
  const rows = await db()`SELECT puzzles FROM houselocked.compiled WHERE id=${session.compiled_id}`;
  if (!rows.length) return error("game_unavailable", "Game is unavailable.", 404);
  const puzzles = parsePuzzles(rows[0].puzzles);
  const result = await db().begin(async tx => {
    const locked = await tx`SELECT solved,attempts,cooldowns FROM houselocked.sessions
      WHERE token_hash=${session.token_hash} FOR UPDATE`;
    if (!locked.length) return { status: 401, body: { error: { code: "not_joined", message: "Join a game first." } } };
    const solved = object<string[]>(locked[0].solved);
    const attempts = object<Record<string,number>>(locked[0].attempts);
    const cooldowns = object<Record<string,string>>(locked[0].cooldowns);
    const next = puzzles.find(p => !solved.includes(p.id));
    if (!next || next.id !== parsed.data.puzzleId)
      return { status: 409, body: { error: { code: "locked_puzzle", message: "This puzzle is not open." } } };
    const until = Date.parse(cooldowns[next.id] || "");
    if (until > Date.now())
      return { status: 429, body: { correct: false, cooldown: true, retryAfterMs: until - Date.now() } };
    if (cooldowns[next.id]) { delete cooldowns[next.id]; attempts[next.id] = 0; }
    if (normalizeAnswer(next.answer) === normalizeAnswer(parsed.data.answer)) {
      const updated = [...solved, next.id];
      await tx`UPDATE houselocked.sessions SET solved=${JSON.stringify(updated)}::jsonb,
        attempts=${JSON.stringify(attempts)}::jsonb,cooldowns=${JSON.stringify(cooldowns)}::jsonb
        WHERE token_hash=${session.token_hash}`;
      return { status: 200, body: { correct: true, fragment: normalizeAnswer(next.answer).charAt(0).toUpperCase(),
        finished: updated.length === puzzles.length } };
    }
    const count = (attempts[next.id] || 0) + 1;
    if (count >= 5) {
      attempts[next.id] = 0;
      cooldowns[next.id] = new Date(Date.now() + 60_000).toISOString();
    } else attempts[next.id] = count;
    await tx`UPDATE houselocked.sessions SET attempts=${JSON.stringify(attempts)}::jsonb,
      cooldowns=${JSON.stringify(cooldowns)}::jsonb WHERE token_hash=${session.token_hash}`;
    return { status: count >= 5 ? 429 : 200,
      body: count >= 5 ? { correct: false, cooldown: true, retryAfterMs: 60_000 } :
        { correct: false, attemptsRemaining: 5 - count } };
  });
  return json(result.body, result.status);
}
