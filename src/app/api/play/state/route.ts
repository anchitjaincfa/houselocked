import type { NextRequest } from "next/server";
import { guestSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { parsePuzzles } from "@/lib/server/game-data";
import { guestPuzzle, normalizeAnswer } from "@/lib/game/compile";
import { error, json } from "@/lib/server/http";
export async function GET(request: NextRequest) {
  const session = await guestSession(request);
  if (!session) return error("not_joined", "Join a game first.", 401);
  const rows = await db()`SELECT g.title,c.puzzles FROM houselocked.games g JOIN houselocked.compiled c ON c.id=${session.compiled_id} WHERE g.id=${session.game_id}`;
  if (!rows.length) return error("game_unavailable", "Game is unavailable.", 404);
  const solved = (typeof session.solved === "string" ? JSON.parse(session.solved) : session.solved) as string[];
  const puzzles = parsePuzzles(rows[0].puzzles);
  const next = puzzles.find(p => !solved.includes(p.id));
  const roomRows = next ? await db()`SELECT room_name FROM houselocked.facts WHERE game_id=${session.game_id} AND room_id=${next.roomId} LIMIT 1` : [];
  const room = next ? { id: next.roomId, name: roomRows[0]?.room_name ?? next.roomId } : null;
  const fragments = Object.fromEntries(puzzles.filter(p => solved.includes(p.id)).map(p => [p.id, normalizeAnswer(p.answer).charAt(0).toUpperCase()]));
  return json({ title: rows[0].title, nickname: session.nickname, solved,
    finished: !next, fragments, room, puzzle: next ? guestPuzzle(next) : null,
    progress: { solved: solved.length, total: puzzles.length } });
}
