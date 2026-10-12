import type { NextRequest } from "next/server";
import { hostGame, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { parsePuzzles } from "@/lib/server/game-data";
import { normalizeAnswer } from "@/lib/game/compile";
import { error, json } from "@/lib/server/http";
type Context = { params: Promise<{ id: string; sessionId: string }> };
export async function POST(request: NextRequest, context: Context) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const { id, sessionId } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  if (!/^[0-9a-f]{64}$/.test(sessionId)) return error("invalid_session", "Invalid team session.", 400);
  const result = await db().begin(async tx => {
    const rows = await tx`SELECT s.solved,c.puzzles FROM houselocked.sessions s
      JOIN houselocked.compiled c ON c.id=s.compiled_id
      WHERE s.token_hash=${sessionId} AND s.game_id=${id} AND s.expires_at > now() FOR UPDATE OF s`;
    if (!rows.length) return null;
    const solved = (typeof rows[0].solved === "string" ? JSON.parse(rows[0].solved) : rows[0].solved) as string[];
    const puzzles = parsePuzzles(rows[0].puzzles);
    const next = puzzles.find(p => !solved.includes(p.id));
    if (!next) return { skipped: false, finished: true };
    const updated = [...solved, next.id];
    await tx`UPDATE houselocked.sessions SET solved=${JSON.stringify(updated)}::jsonb WHERE token_hash=${sessionId}`;
    return { skipped: true, puzzleId: next.id, fragment: normalizeAnswer(next.answer).charAt(0).toUpperCase(),
      finished: updated.length === puzzles.length };
  });
  return result ? json(result) : error("unknown_session", "Team session not found.", 404);
}
