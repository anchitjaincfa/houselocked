import type { NextRequest } from "next/server";
import { z } from "zod";
import { guestSession, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { parsePuzzles } from "@/lib/server/game-data";
import { error, json } from "@/lib/server/http";
const schema = z.object({ puzzleId: z.string().max(40) });
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const session = await guestSession(request);
  if (!session) return error("not_joined", "Join a game first.", 401);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("invalid_request", "Choose an open puzzle.", 400);
  const rows = await db()`SELECT puzzles FROM houselocked.compiled WHERE id=${session.compiled_id}`;
  const puzzles = parsePuzzles(rows[0].puzzles);
  const solved = (typeof session.solved === "string" ? JSON.parse(session.solved) : session.solved) as string[];
  const next = puzzles.find(p => !solved.includes(p.id));
  if (!next || next.id !== parsed.data.puzzleId) return error("locked_puzzle", "This puzzle is not open.", 409);
  const hints = (typeof session.hints === "string" ? JSON.parse(session.hints) : session.hints) as Record<string,number>;
  const index = Math.min(hints[next.id] || 0, next.hints.length - 1);
  hints[next.id] = Math.min(index + 1, next.hints.length);
  await db()`UPDATE houselocked.sessions SET hints=${JSON.stringify(hints)}::jsonb WHERE token_hash=${session.token_hash}`;
  return json({ hint: next.hints[index], hintsUsed: hints[next.id] });
}
