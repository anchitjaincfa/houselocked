import { describe, expect, it } from "vitest";
import { compileGame, guestPuzzle } from "./compile";
import { demoInput, demoCompile } from "./demo";
import { templates } from "./templates";

describe("game compiler", () => {
  it("has a 24-template library and a deterministic playable sample", () => {
    expect(templates).toHaveLength(24);
    expect(demoCompile.gates.passed).toBe(true);
    expect(demoCompile.puzzles).toHaveLength(8);
    expect(compileGame(demoInput, 8, 71)).toEqual(demoCompile);
  });
  it("never includes answers in guest puzzle fields", () => {
    for (const puzzle of demoCompile.puzzles) {
      const guest = guestPuzzle(puzzle);
      expect(guest).not.toHaveProperty("answer");
      expect(guest).not.toHaveProperty("factIds");
      expect(JSON.stringify(guest).toLowerCase()).not.toContain(`"answer":`);
    }
  });
  it("rejects unsafe and unconfirmed facts", () => {
    const bad = { ...demoInput, facts: demoInput.facts.map(fact => ({ ...fact, confirmed: false })) };
    expect(compileGame(bad).gates.passed).toBe(false);
    const unsafe = { ...demoInput, facts: demoInput.facts.map(fact => ({ ...fact, hazard: true })) };
    expect(compileGame(unsafe).gates.passed).toBe(false);
  });
});
