import type { NextRequest } from "next/server";
import { z } from "zod";
import { guestSession, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { parsePuzzles } from "@/lib/server/game-data";
import { error, json } from "@/lib/server/http";

const schema = z.object({ puzzleId: z.string().max(40) });
function object<T>(value: T | string): T {
  return (typeof value === "string" ? JSON.parse(value) : value) as T;
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const session = await guestSession(request);
  if (!session) return error("not_joined", "Join a game first.", 401);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("invalid_request", "Choose an open puzzle.", 400);

  // Serialize hint requests with answers and host controls on the session row.
  // Read the active puzzle and hint count after acquiring the lock.
  const result = await db().begin(async tx => {
    const rows = await tx`SELECT s.solved,s.hints,c.puzzles
      FROM houselocked.sessions s
      JOIN houselocked.games g ON g.id=s.game_id
      JOIN houselocked.compiled c ON c.id=s.compiled_id
      WHERE s.token_hash=${session.token_hash} AND s.expires_at > now()
        AND g.status='live' AND g.compiled_id=s.compiled_id
      FOR UPDATE OF s`;
    if (!rows.length) return { status: 401, body: { error: { code: "not_joined", message: "Join a game first." } } };

    const puzzles = parsePuzzles(rows[0].puzzles);
    const solved = object<string[]>(rows[0].solved);
    const next = puzzles.find(p => !solved.includes(p.id));
    if (!next || next.id !== parsed.data.puzzleId)
      return { status: 409, body: { error: { code: "locked_puzzle", message: "This puzzle is not open." } } };

    const hints = object<Record<string, number>>(rows[0].hints);
    const used = hints[next.id] || 0;
    if (used >= next.hints.length)
      return { status: 409, body: { error: { code: "no_more_hints", message: "All hints for this puzzle are revealed." } } };

    const hintsUsed = used + 1;
    await tx`UPDATE houselocked.sessions
      SET hints=jsonb_set(COALESCE(hints,'{}'::jsonb), ARRAY[${next.id}], to_jsonb(${hintsUsed}::int), true)
      WHERE token_hash=${session.token_hash}`;
    return { status: 200, body: { hint: next.hints[used], hintsUsed } };
  });
  return json(result.body, result.status);
}
