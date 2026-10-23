import { describe, expect, it } from "vitest";
import { answerLeaked, compileGame } from "./compile";
import { demoInput } from "./demo";
import { DEFAULT_STYLE, THEME_PACKS, templateAllowedForAge, type GameStyle } from "./theme";

describe("theme packs", () => {
  it("offers three named packs and keeps answer logic unchanged across stories", () => {
    expect(Object.keys(THEME_PACKS)).toEqual(["halloween", "birthday", "winter"]);
    const birthday = compileGame(demoInput, 8, 71, { ...DEFAULT_STYLE, themeId: "birthday" });
    const winter = compileGame(demoInput, 8, 71, { ...DEFAULT_STYLE, themeId: "winter" });
    expect(birthday.gates.passed).toBe(true);
    expect(winter.gates.passed).toBe(true);
    expect(birthday.puzzles.map(p => p.answer)).toEqual(winter.puzzles.map(p => p.answer));
    expect(birthday.puzzles.map(p => p.prompt)).not.toEqual(winter.puzzles.map(p => p.prompt));
    expect(compileGame(demoInput, 8, 71, { ...DEFAULT_STYLE, themeId: "birthday" })).toEqual(birthday);
  });

  it("uses simpler eligible operations for family players", () => {
    const family: GameStyle = { themeId: "halloween", agePreset: "family", intensity: "gentle" };
    const result = compileGame(demoInput, 8, 71, family);
    expect(result.gates.passed).toBe(true);
    for (const puzzle of result.puzzles.slice(0, -1)) {
      expect(templateAllowedForAge(puzzle.templateId, "family")).toBe(true);
      expect(puzzle.style).toEqual(family);
    }
    expect(result.puzzles.at(-1)?.style).toEqual(family);
  });

  it("keeps themed copy from leaking an answer", () => {
    for (const themeId of ["halloween", "birthday", "winter"] as const) {
      const result = compileGame(demoInput, 8, 71, { ...DEFAULT_STYLE, themeId });
      expect(result.gates.passed).toBe(true);
      for (const puzzle of result.puzzles) expect(answerLeaked(puzzle.prompt, puzzle.answer)).toBe(false);
    }
  });
});
