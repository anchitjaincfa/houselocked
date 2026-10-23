import { buildPuzzle, templates, type Template } from "./templates";
import { DEFAULT_STYLE, decoratePrompt, templateAllowedForAge, type GameStyle } from "./theme";
import type { CompileResult, Fact, GameInput, GuestPuzzle, Puzzle } from "./types";

export function normalizeAnswer(value: string): string {
  return value.trim().toLocaleLowerCase("en-US").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
}
export function answerLeaked(prompt: string, answer: string): boolean {
  if (normalizeAnswer(answer).length < 3) return false;
  const tokens: string[]=prompt.toLocaleLowerCase("en-US").match(/[a-z0-9]+/g) || [];
  return tokens.includes(normalizeAnswer(answer));
}
function hash32(value: string): number {
  let hash=2166136261; for(const char of value){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);} return hash>>>0;
}
function eligible(f: Fact): boolean {
  if (!f.confirmed || f.sensitive || f.offLimits || f.hazard || !f.locator.trim()) return false;
  if (f.kind === "count") return f.fixed !== false && /^[2-9]$/.test(f.value.trim());
  const value = normalizeAnswer(f.value);
  if (!/^[a-z]{3,24}$/.test(value)) return false;
  const descriptor = `${f.locator} ${f.label}`.toLocaleLowerCase("en-US");
  const raw = f.value.trim().toLocaleLowerCase("en-US");
  const reversed = [...raw].reverse().join("");
  const words: string[] = descriptor.match(/[a-z0-9]+/g) || [];
  return !words.includes(raw) && !words.includes(reversed);
}
function choicesFor(f: Fact, facts: Fact[], seed: number, ordinal: number, style: GameStyle): {template:Template; partner?:Fact}[] {
  const result: {template:Template; partner?:Fact}[]=[];
  for(const template of templates) {
    if(template.id==="final-meta" || template.kind!==f.kind || !templateAllowedForAge(template.id, style.agePreset)) continue;
    if(!template.pairKind){result.push({template});continue;}
    const partners=facts.filter(other=>other.id!==f.id && other.kind===template.pairKind && other.roomId!==f.roomId);
    if(partners.length){ const sorted=[...partners].sort((a,b)=>hash32(`${seed}:${ordinal}:${a.id}`)-hash32(`${seed}:${ordinal}:${b.id}`)); result.push({template,partner:sorted[0]}); }
  }
  return result;
}
export function compileGame(input: GameInput, target=8, seed=1, style: GameStyle=DEFAULT_STYLE): CompileResult {
  const errors:string[]=[];
  if(!Number.isInteger(target)||target<5||target>12) errors.push("Choose 5–12 puzzles.");
  const rooms=input.rooms.filter(r=>!r.excluded);
  if(rooms.length<2) errors.push("Add at least two playable rooms.");
  if(rooms.length>target-1) errors.push("Choose more puzzles or fewer rooms so each room has a clue before the final lock.");
  const roomIds=new Set(rooms.map(r=>r.id));
  const facts=input.facts.filter(f=>roomIds.has(f.roomId)&&eligible(f));
  if(facts.length<target-1) errors.push(`Confirm at least ${target-1} safe facts with locators.`);
  for(const room of rooms) if(!facts.some(f=>f.roomId===room.id)) errors.push(`Confirm a safe fact in ${room.name}.`);
  if(new Set(facts.map(f=>f.kind)).size<3) errors.push("Confirm at least three kinds of facts: objects, counts, colors, or visible words.");
  if(errors.length) return {seed,puzzles:[],gates:{passed:false,errors}};
  const ordered=[...facts].sort((a,b)=>hash32(`${seed}:${a.id}`)-hash32(`${seed}:${b.id}`));
  const selected:Fact[]=[];
  for(const room of rooms){if(selected.length>=target-1)break;const first=ordered.find(f=>f.roomId===room.id&&!selected.includes(f));if(first)selected.push(first);}
  for(const fact of ordered){if(selected.length>=target-1)break;if(!selected.includes(fact))selected.push(fact);}
  const usedTemplates=new Set<string>();
  const regular=selected.map((fact,ordinal)=>{
    const choices=choicesFor(fact,facts,seed,ordinal,style);
    const ranked=[...choices].sort((a,b)=>{
      const aa=(usedTemplates.has(a.template.id)?1:0)*0x100000000+hash32(`${seed}:${fact.id}:${a.template.id}`);
      const bb=(usedTemplates.has(b.template.id)?1:0)*0x100000000+hash32(`${seed}:${fact.id}:${b.template.id}`);
      return aa-bb;
    });
    const chosen=ranked[0]; usedTemplates.add(chosen.template.id);
    const room=rooms.find(r=>r.id===chosen.partner?.roomId)?.name;
    const base=buildPuzzle(fact,chosen.template,ordinal,chosen.partner,room);
    const themed=decoratePrompt(base.prompt,ordinal,false,style);
    return {...base,prompt:answerLeaked(themed,base.answer)?base.prompt:themed,style};
  });
  if(usedTemplates.size<Math.min(4,regular.length)) errors.push("The game needs at least four puzzle mechanisms.");
  const metaAnswer=regular.map(p=>normalizeAnswer(p.answer)[0]).join("");
  const final:Puzzle={id:`p${regular.length+1}`,roomId:regular[regular.length-1].roomId,templateId:"final-meta",
    prompt:decoratePrompt(`The final lock needs ${regular.length} symbols. Enter the first character of each earlier answer, in puzzle order, without spaces.`,regular.length,true,style), style,
    answer:metaAnswer, hints:["Review the answers you already solved.","The symbols follow the order of the earlier puzzles."],
    factIds:[...new Set(regular.flatMap(p=>p.factIds))], dependsOn:regular.map(p=>p.id)};
  const puzzles=[...regular,final];
  for(const p of puzzles){
    if(!p.answer || answerLeaked(p.prompt,p.answer)) errors.push(`A clue reveals or lacks its answer: ${p.id}.`);
    if(!p.factIds.every(id=>facts.some(f=>f.id===id))) errors.push(`Unconfirmed fact in ${p.id}.`);
  }
  return {seed,puzzles:errors.length?[]:puzzles,gates:{passed:errors.length===0,errors}};
}
export function guestPuzzle(p: Puzzle): GuestPuzzle {
  return {id:p.id,roomId:p.roomId,templateId:p.templateId,prompt:p.prompt,hintsAvailable:p.hints.length};
}

