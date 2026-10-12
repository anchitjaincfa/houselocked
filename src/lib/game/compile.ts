import { buildPuzzle, templates } from "./templates";
import type { CompileResult, Fact, GameInput, GuestPuzzle, Puzzle } from "./types";

export function normalizeAnswer(value: string): string {
  return value.trim().toLocaleLowerCase("en-US").replace(/\s+/g, " ");
}

function hash32(value: string): number {
  let hash = 2166136261;
  for (const char of value) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  return hash >>> 0;
}

function eligible(fact: Fact): boolean {
  return fact.confirmed && !fact.sensitive && !fact.offLimits && !fact.hazard &&
    !!fact.locator.trim() && !!fact.value.trim() &&
    (fact.kind !== "count" || (/^[2-9]$/.test(fact.value) && fact.fixed !== false));
}

export function compileGame(input: GameInput, target = 8, seed = 1): CompileResult {
  const errors: string[] = [];
  if (!Number.isInteger(target) || target < 5 || target > 12) errors.push("Choose 5–12 puzzles.");
  const rooms = input.rooms.filter(room => !room.excluded);
  if (rooms.length < 2) errors.push("Add at least two playable rooms.");
  const validRoomIds = new Set(rooms.map(room => room.id));
  const facts = input.facts.filter(fact => validRoomIds.has(fact.roomId) && eligible(fact));
  if (facts.length < target) errors.push(`Confirm at least ${target} safe facts with locators.`);
  for (const room of rooms) if (!facts.some(fact => fact.roomId === room.id)) errors.push(`Confirm a safe fact in ${room.name}.`);
  const kinds = new Set(facts.map(fact => fact.kind));
  if (kinds.size < 3) errors.push("Confirm at least three kinds of facts: objects, counts, colors, or visible words.");
  if (errors.length) return { seed, puzzles: [], gates: { passed: false, errors } };

  const ordered = [...facts].sort((a, b) => hash32(`${seed}:${a.id}`) - hash32(`${seed}:${b.id}`));
  const selected: Fact[] = [];
  for (const room of rooms) {
    const fact = ordered.find(item => item.roomId === room.id && !selected.includes(item));
    if (fact) selected.push(fact);
  }
  for (const fact of ordered) {
    if (selected.length >= target) break;
    if (!selected.includes(fact)) selected.push(fact);
  }
  const templateUsage = new Set<string>();
  const puzzles = selected.map((fact, ordinal) => {
    const choices = templates.filter(template => template.kind === fact.kind);
    const index = hash32(`${seed}:${fact.id}:template`) % choices.length;
    const template = choices[index];
    templateUsage.add(template.id);
    return buildPuzzle(fact, template, ordinal);
  });
  if (templateUsage.size < 3) errors.push("The game needs at least three puzzle styles.");
  for (const puzzle of puzzles) {
    if (normalizeAnswer(puzzle.prompt).includes(normalizeAnswer(puzzle.answer))) {
      errors.push(`A clue reveals its own answer: ${puzzle.id}.`);
    }
  }
  return { seed, puzzles: errors.length ? [] : puzzles, gates: { passed: errors.length === 0, errors } };
}

export function guestPuzzle(puzzle: Puzzle): GuestPuzzle {
  return { id: puzzle.id, roomId: puzzle.roomId, templateId: puzzle.templateId,
    prompt: puzzle.prompt, hintsAvailable: puzzle.hints.length };
}
