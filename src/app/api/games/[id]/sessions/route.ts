import type { NextRequest } from "next/server";
import { hostGame } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { parsePuzzles } from "@/lib/server/game-data";
import { error, json } from "@/lib/server/http";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: NextRequest, context: Context) {
  const { id } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  const rows = await db()`SELECT s.token_hash,s.nickname,s.solved,s.created_at,c.puzzles
    FROM houselocked.sessions s JOIN houselocked.compiled c ON c.id=s.compiled_id
    WHERE s.game_id=${id} AND s.expires_at > now() ORDER BY s.created_at DESC LIMIT 100`;
  return json({ sessions: rows.map(row => {
    const puzzles = parsePuzzles(row.puzzles);
    const solved = (typeof row.solved === "string" ? JSON.parse(row.solved) : row.solved) as string[];
    return { sessionId: row.token_hash, nickname: row.nickname, solved: solved.length,
      total: puzzles.length, currentPuzzleId: puzzles.find(p => !solved.includes(p.id))?.id ?? null,
      createdAt: row.created_at };
  }) });
}
