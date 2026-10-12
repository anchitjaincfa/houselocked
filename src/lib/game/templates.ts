import type { Fact, FactKind, Puzzle } from "./types";

export type Template = {
  id: string; kind: FactKind; pairKind?: FactKind;
  derive: (fact: Fact, partner?: Fact) => string;
  prompt: (fact: Fact, partner?: Fact, partnerRoom?: string) => string;
  hint: (fact: Fact, partner?: Fact) => string;
};
const word = (value: string) => value.trim().toLowerCase().replace(/[^a-z]/g, "");
const reverse = (value: string) => [...word(value)].reverse().join("");
const vowels = (value: string) => (word(value).match(/[aeiou]/g) || []).length;
const caesar = (value: string) => word(value).replace(/[a-z]/g, c => String.fromCharCode(97 + (c.charCodeAt(0) - 96) % 26));
const roman = (n: number) => ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"][n] || "";
const n = (fact: Fact) => Number(fact.value);

// Each entry has a distinct answer operation. No answer is supplied by model-written copy.
export const templates: readonly Template[] = [
  { id:"object-hunt", kind:"object", derive:f=>word(f.value), prompt:f=>`At ${f.locator}, identify the object that waits there.`, hint:f=>`Look closely at ${f.locator}.` },
  { id:"object-reversal", kind:"object", derive:f=>reverse(f.value), prompt:f=>`Find the object at ${f.locator}. Write its name backward.`, hint:f=>`Start with the final letter of the object's name.` },
  { id:"object-first-pair", kind:"object", derive:f=>word(f.value).slice(0,2), prompt:f=>`Find the object at ${f.locator}. Enter the first two letters of its name.`, hint:f=>`Use exactly two letters.` },
  { id:"object-last-pair", kind:"object", derive:f=>word(f.value).slice(-2), prompt:f=>`Find the object at ${f.locator}. Enter the last two letters of its name.`, hint:f=>`Use exactly two letters.` },
  { id:"object-letter-lock", kind:"object", derive:f=>String(word(f.value).length), prompt:f=>`Find the object at ${f.locator}. How many letters are in its name?`, hint:f=>`Count letters, not syllables.` },
  { id:"object-vowel-lock", kind:"object", derive:f=>String(vowels(f.value)), prompt:f=>`Find the object at ${f.locator}. How many vowels are in its name?`, hint:f=>`Count a, e, i, o and u.` },
  { id:"count-hunt", kind:"count", derive:f=>String(n(f)), prompt:f=>`Count the ${f.label} at ${f.locator}. Enter the total.`, hint:f=>`Count each ${f.label} once.` },
  { id:"count-double", kind:"count", derive:f=>String(n(f)*2), prompt:f=>`Count the ${f.label} at ${f.locator}, then double that number.`, hint:f=>`Multiply your count by two.` },
  { id:"count-square", kind:"count", derive:f=>String(n(f)*n(f)), prompt:f=>`Count the ${f.label} at ${f.locator}. Multiply that count by itself.`, hint:f=>`The answer is the count squared.` },
  { id:"count-complement", kind:"count", derive:f=>String(10-n(f)), prompt:f=>`Count the ${f.label} at ${f.locator}. How many more would make ten?`, hint:f=>`Subtract your count from ten.` },
  { id:"count-roman", kind:"count", derive:f=>roman(n(f)).toLowerCase(), prompt:f=>`Count the ${f.label} at ${f.locator}. Enter that number as a Roman numeral.`, hint:f=>`Use I, V and X.` },
  { id:"count-clock", kind:"count", derive:f=>String((n(f)+6-1)%12+1), prompt:f=>`Count the ${f.label} at ${f.locator}. Move six hours ahead on a clock from that number.`, hint:f=>`Wrap after twelve.` },
  { id:"color-hunt", kind:"color", derive:f=>word(f.value), prompt:f=>`At ${f.locator}, what color is the ${f.label}?`, hint:f=>`Name its main color.` },
  { id:"color-reversal", kind:"color", derive:f=>reverse(f.value), prompt:f=>`Find the ${f.label} at ${f.locator}. Write its color backward.`, hint:f=>`Begin with the color's last letter.` },
  { id:"color-first-pair", kind:"color", derive:f=>word(f.value).slice(0,2), prompt:f=>`Find the ${f.label} at ${f.locator}. Enter the first two letters of its color.`, hint:f=>`Use two letters only.` },
  { id:"color-last-pair", kind:"color", derive:f=>word(f.value).slice(-2), prompt:f=>`Find the ${f.label} at ${f.locator}. Enter the last two letters of its color.`, hint:f=>`Use two letters only.` },
  { id:"color-letter-lock", kind:"color", derive:f=>String(word(f.value).length), prompt:f=>`Find the ${f.label} at ${f.locator}. How many letters are in its color?`, hint:f=>`Spell the color before counting.` },
  { id:"color-vowel-lock", kind:"color", derive:f=>String(vowels(f.value)), prompt:f=>`Find the ${f.label} at ${f.locator}. How many vowels are in its color?`, hint:f=>`Count a, e, i, o and u.` },
  { id:"text-transcription", kind:"text", derive:f=>word(f.value), prompt:f=>`Read the visible word on the ${f.label} at ${f.locator}. Enter it.`, hint:f=>`Copy the word on the object.` },
  { id:"text-reversal", kind:"text", derive:f=>reverse(f.value), prompt:f=>`Read the word on the ${f.label} at ${f.locator}. Enter it backward.`, hint:f=>`Start with the final letter.` },
  { id:"text-first-pair", kind:"text", derive:f=>word(f.value).slice(0,2), prompt:f=>`Read the word on the ${f.label} at ${f.locator}. Enter its first two letters.`, hint:f=>`Use two letters only.` },
  { id:"text-last-pair", kind:"text", derive:f=>word(f.value).slice(-2), prompt:f=>`Read the word on the ${f.label} at ${f.locator}. Enter its last two letters.`, hint:f=>`Use two letters only.` },
  { id:"text-letter-lock", kind:"text", derive:f=>String(word(f.value).length), prompt:f=>`Read the word on the ${f.label} at ${f.locator}. How many letters does it have?`, hint:f=>`Count letters only.` },
  { id:"text-caesar", kind:"text", derive:f=>caesar(f.value), prompt:f=>`Read the word on the ${f.label} at ${f.locator}. Shift each letter one forward in the alphabet.`, hint:f=>`A becomes B; Z becomes A.` },
  { id:"count-sum", kind:"count", pairKind:"count", derive:(f,p)=>String(n(f)+n(p!)), prompt:(f,p,r)=>`Count the ${f.label} at ${f.locator}. Then count the ${p!.label} in ${r} at ${p!.locator}. Add the two counts.`, hint:()=>`Add both confirmed counts.` },
  { id:"object-acrostic", kind:"object", pairKind:"object", derive:(f,p)=>word(f.value).slice(0,2)+word(p!.value).slice(0,2), prompt:(f,p,r)=>`Find the object at ${f.locator}. Then find the object in ${r} at ${p!.locator}. Join the first two letters of each name in that order.`, hint:()=>`The first object contributes two letters, then the second contributes two.` },
  { id:"text-chain", kind:"text", pairKind:"text", derive:(f,p)=>word(f.value).slice(-2)+word(p!.value).slice(0,2), prompt:(f,p,r)=>`Read the word on the ${f.label} at ${f.locator}, then the word on the ${p!.label} in ${r} at ${p!.locator}. Join the last two letters of the first to the first two of the second.`, hint:()=>`Take two letters from each visible word.` },
  { id:"final-meta", kind:"text", derive:()=>"", prompt:()=>"", hint:()=>"" },
];

export function buildPuzzle(fact: Fact, template: Template, ordinal: number, partner?: Fact, partnerRoom?: string): Puzzle {
  return { id:`p${ordinal+1}`, roomId:fact.roomId, templateId:template.id,
    prompt:template.prompt(fact,partner,partnerRoom), answer:template.derive(fact,partner),
    hints:[template.hint(fact,partner),`Check ${fact.locator}; ask the host if the setup changed.`],
    factIds:partner?[fact.id,partner.id]:[fact.id] };
}
