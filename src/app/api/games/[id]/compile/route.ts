import type { NextRequest } from "next/server";
import { z } from "zod";
import { hostGame, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { error, json } from "@/lib/server/http";
import { loadInput, inputHash } from "@/lib/server/game-data";
import { compileGame, guestPuzzle } from "@/lib/game/compile";
type Context = { params: Promise<{ id: string }> };
const schema = z.object({ target: z.number().int().min(5).max(12).default(8), seed: z.number().int().min(0).max(2147483647).default(1) });
export async function POST(request: NextRequest, context: Context) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const { id } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return error("invalid_request", "Choose 5–12 puzzles.", 400);
  const input = await loadInput(id);
  const result = compileGame(input, parsed.data.target, parsed.data.seed);
  if (!result.gates.passed) return json({ gateReport: result.gates }, 422);
  const compiledId = crypto.randomUUID();
  await db()`INSERT INTO houselocked.compiled (id,game_id,input_hash,seed,puzzles)
    VALUES (${compiledId},${id},${inputHash(input)},${result.seed},${JSON.stringify(result.puzzles)}::jsonb)`;
  return json({ compiledId, gateReport: result.gates, puzzles: result.puzzles.map(guestPuzzle), hostPuzzles: result.puzzles,
    note: "Host can review the sequence; answers are kept on the server." });
}

export async function GET(request: NextRequest, context: Context) {
  const { id } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  const compiledId = request.nextUrl.searchParams.get("compiledId");
  if (!compiledId) return error("invalid_request", "Choose a compiled game.", 400);
  const rows = await db()`SELECT id,seed,puzzles,created_at,input_hash FROM houselocked.compiled WHERE id=${compiledId} AND game_id=${id}`;
  if (!rows.length) return error("unknown_compile", "Compiled game not found.", 404);
  const puzzles = (typeof rows[0].puzzles === "string" ? JSON.parse(rows[0].puzzles) : rows[0].puzzles) as import("@/lib/game/types").Puzzle[];
  const current = rows[0].input_hash === inputHash(await loadInput(id));
  return json({ compiledId, seed: rows[0].seed, puzzles: puzzles.map(guestPuzzle), hostPuzzles: puzzles, createdAt: rows[0].created_at, current });
}
