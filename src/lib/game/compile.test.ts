import { describe, expect, it } from "vitest";
import { compileGame, guestPuzzle, normalizeAnswer } from "./compile";
import { demoInput, demoCompile } from "./demo";
import { buildPuzzle, templates } from "./templates";

describe("game compiler",()=>{
  it("has 28 answer operations, including composites and a meta, and a deterministic sample",()=>{
    expect(templates).toHaveLength(28);
    expect(new Set(templates.map(t=>t.id)).size).toBe(28);
    expect(demoCompile.gates.passed).toBe(true);
    expect(demoCompile.puzzles).toHaveLength(8);
    expect(demoCompile.puzzles.at(-1)?.templateId).toBe("final-meta");
    expect(compileGame(demoInput,8,71)).toEqual(demoCompile);
  });
  it("derives the meta from preceding answers in order",()=>{
    const parts=demoCompile.puzzles.slice(0,-1).map(p=>normalizeAnswer(p.answer)[0]).join("");
    expect(demoCompile.puzzles.at(-1)?.answer).toBe(parts);
    expect(demoCompile.puzzles.at(-1)?.dependsOn).toHaveLength(7);
  });
  it("never includes answers or fact IDs in guest payloads",()=>{
    for(const puzzle of demoCompile.puzzles){const guest=guestPuzzle(puzzle);expect(guest).not.toHaveProperty("answer");expect(guest).not.toHaveProperty("factIds");expect(guest).not.toHaveProperty("dependsOn");}
  });
  it("rejects unsafe, unconfirmed, and insufficient facts",()=>{
    expect(compileGame({...demoInput,facts:demoInput.facts.map(f=>({...f,confirmed:false}))}).gates.passed).toBe(false);
    expect(compileGame({...demoInput,facts:demoInput.facts.map(f=>({...f,hazard:true}))}).gates.passed).toBe(false);
    expect(compileGame({...demoInput,facts:demoInput.facts.slice(0,2)}).gates.passed).toBe(false);
  });
  it("derives composites only from confirmed facts and rejects leaked answers",()=>{
    const counts=demoInput.facts.filter(f=>f.kind==="count");
    const t=templates.find(t=>t.id==="count-sum")!;
    const p=buildPuzzle(counts[0],t,0,counts[1],"Kitchen");
    expect(p.answer).toBe("7");expect(p.factIds).toEqual(["f2","f6"]);
    const leaked={...demoInput,facts:demoInput.facts.map(f=>f.id==="f1"?{...f,locator:"clock"}:f)};
    expect(compileGame(leaked,8,71).gates.passed).toBe(false);
  });
});
