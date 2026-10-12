import { createHash } from "node:crypto";
import { db } from "./db";
import type { GameInput, Puzzle } from "@/lib/game/types";
export async function loadInput(gameId: string): Promise<GameInput> {
  const games = await db()`SELECT title FROM houselocked.games WHERE id=${gameId}`;
  const rows = await db()`SELECT id,room_id,room_name,kind,label,value,locator,confirmed,sensitive,off_limits,hazard,fixed FROM houselocked.facts WHERE game_id=${gameId} ORDER BY id`;
  const rooms = [...new Map(rows.map(row => [row.room_id as string, { id: row.room_id as string, name: row.room_name as string }])).values()];
  return { id: gameId, title: games[0]?.title ?? "House hunt", rooms,
    facts: rows.map(row => ({ id: row.id, roomId: row.room_id, kind: row.kind, label: row.label,
      value: row.value, locator: row.locator, confirmed: row.confirmed,
      sensitive: row.sensitive, offLimits: row.off_limits, hazard: row.hazard, fixed: row.fixed })) } as GameInput;
}
export function inputHash(input: GameInput) {
  return createHash("sha256").update(JSON.stringify(input)).digest("hex");
}
export function parsePuzzles(value: unknown): Puzzle[] {
  return (typeof value === "string" ? JSON.parse(value) : value) as Puzzle[];
}
