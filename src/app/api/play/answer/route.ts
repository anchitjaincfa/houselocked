import type { NextRequest } from "next/server";
import { z } from "zod";
import { guestSession, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { parsePuzzles } from "@/lib/server/game-data";
import { normalizeAnswer } from "@/lib/game/compile";
import { error, json } from "@/lib/server/http";
const schema = z.object({ puzzleId: z.string().max(40), answer: z.string().max(100) });
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const session = await guestSession(request);
  if (!session) return error("not_joined", "Join a game first.", 401);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("invalid_request", "Enter an answer.", 400);
  const rows = await db()`SELECT puzzles FROM houselocked.compiled WHERE id=${session.compiled_id}`;
  const puzzles = parsePuzzles(rows[0].puzzles);
  const solved = (typeof session.solved === "string" ? JSON.parse(session.solved) : session.solved) as string[];
  const next = puzzles.find(p => !solved.includes(p.id));
  if (!next || next.id !== parsed.data.puzzleId) return error("locked_puzzle", "This puzzle is not open.", 409);
  const attempts = (typeof session.attempts === "string" ? JSON.parse(session.attempts) : session.attempts) as Record<string,number>;
  if ((attempts[next.id] || 0) >= 5) return json({ correct: false, cooldown: true, message: "Ask your host for help." }, 429);
  const correct = normalizeAnswer(next.answer) === normalizeAnswer(parsed.data.answer);
  if (correct) {
    const updated = [...solved, next.id];
    await db()`UPDATE houselocked.sessions SET solved=${JSON.stringify(updated)}::jsonb WHERE token_hash=${session.token_hash}`;
    return json({ correct: true, fragment: normalizeAnswer(next.answer).charAt(0).toUpperCase(), finished: updated.length === puzzles.length });
  }
  attempts[next.id] = (attempts[next.id] || 0) + 1;
  await db()`UPDATE houselocked.sessions SET attempts=${JSON.stringify(attempts)}::jsonb WHERE token_hash=${session.token_hash}`;
  return json({ correct: false, attemptsRemaining: 5 - attempts[next.id] });
}
