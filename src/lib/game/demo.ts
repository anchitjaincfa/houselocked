import { compileGame, guestPuzzle, normalizeAnswer } from "./compile";
import type { GameInput } from "./types";

export const demoInput: GameInput = {
  id: "sample-house", title: "The House at Midnight",
  rooms: [
    { id: "living", name: "Living room" },
    { id: "kitchen", name: "Kitchen" },
    { id: "study", name: "Study" },
  ],
  facts: [
    { id: "f1", roomId: "living", kind: "object", label: "mantel object", value: "clock", locator: "the mantel", confirmed: true, fixed: true },
    { id: "f2", roomId: "living", kind: "count", label: "cushions", value: "4", locator: "the sofa", confirmed: true, fixed: true },
    { id: "f3", roomId: "living", kind: "color", label: "rug", value: "red", locator: "the middle of the room", confirmed: true, fixed: true },
    { id: "f4", roomId: "living", kind: "text", label: "poster", value: "moon", locator: "the wall beside the door", confirmed: true, fixed: true },
    { id: "f5", roomId: "kitchen", kind: "object", label: "shelf object", value: "teapot", locator: "the high open shelf", confirmed: true, fixed: true },
    { id: "f6", roomId: "kitchen", kind: "count", label: "mugs", value: "3", locator: "the open mug rack", confirmed: true, fixed: true },
    { id: "f7", roomId: "kitchen", kind: "color", label: "towel", value: "blue", locator: "the hook by the table", confirmed: true, fixed: true },
    { id: "f8", roomId: "kitchen", kind: "text", label: "calendar", value: "october", locator: "the wall by the table", confirmed: true, fixed: true },
    { id: "f9", roomId: "study", kind: "object", label: "desk object", value: "globe", locator: "the desk corner", confirmed: true, fixed: true },
    { id: "f10", roomId: "study", kind: "count", label: "framed prints", value: "2", locator: "the wall above the desk", confirmed: true, fixed: true },
    { id: "f11", roomId: "study", kind: "color", label: "lamp", value: "green", locator: "the reading table", confirmed: true, fixed: true },
    { id: "f12", roomId: "study", kind: "text", label: "book cover", value: "atlas", locator: "the reading table", confirmed: true, fixed: true },
  ],
};

export const demoCompile = compileGame(demoInput, 8, 71);
if (!demoCompile.gates.passed) throw new Error(`Invalid sample game: ${demoCompile.gates.errors.join(", ")}`);

export function demoState() {
  return {
    id: demoInput.id, title: demoInput.title, theme: "Halloween",
    rooms: demoInput.rooms,
    puzzles: demoCompile.puzzles.map(guestPuzzle),
    note: "Hand-tagged sample house. Progress stays in this browser; no home photos are uploaded.",
  };
}

export function checkDemoAnswer(puzzleId: string, answer: string): boolean | null {
  const puzzle = demoCompile.puzzles.find(item => item.id === puzzleId);
  return puzzle ? normalizeAnswer(puzzle.answer) === normalizeAnswer(answer) : null;
}

export function demoHint(puzzleId: string, level: number): string | null {
  const puzzle = demoCompile.puzzles.find(item => item.id === puzzleId);
  if (!puzzle || !Number.isInteger(level) || level < 1 || level > puzzle.hints.length) return null;
  return puzzle.hints[level - 1];
}
