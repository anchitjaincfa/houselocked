import type { GameStyle } from "./theme";
export type FactKind = "object" | "count" | "color" | "text";
export type Fact = {
  id: string; roomId: string; kind: FactKind; label: string; value: string;
  locator: string; confirmed: boolean; sensitive?: boolean; offLimits?: boolean;
  hazard?: boolean; fixed?: boolean;
};
export type Room = { id: string; name: string; excluded?: boolean };
export type GameInput = { id: string; title: string; rooms: Room[]; facts: Fact[] };
export type Puzzle = {
  id: string; roomId: string; templateId: string; prompt: string; answer: string; style?: GameStyle;
  hints: [string, string]; factIds: string[]; dependsOn?: string[];
};
export type CompileResult = { seed: number; puzzles: Puzzle[]; gates: { passed: boolean; errors: string[] } };
export type GuestPuzzle = Omit<Puzzle, "answer" | "hints" | "factIds" | "dependsOn"> & { hintsAvailable: number };

