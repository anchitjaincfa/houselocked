import type { Fact, Puzzle } from "./types";

type Template = { id: string; kind: Fact["kind"]; prompt: (fact: Fact) => string; hint: (fact: Fact) => string };

// Four distinct clue treatments per fact kind. All answers come from confirmed host facts.
export const templates: readonly Template[] = [
  { id: "object-locator", kind: "object", prompt: f => `Find the object at ${f.locator}. What is it?`, hint: f => `Look at ${f.locator}.` },
  { id: "object-riddle", kind: "object", prompt: f => `At ${f.locator}, name the object that fits this clue.`, hint: f => `The clue is in the room.` },
  { id: "object-focus", kind: "object", prompt: f => `Focus on ${f.locator}. Enter the name of the object there.`, hint: f => `Look closely at that spot.` },
  { id: "object-spotlight", kind: "object", prompt: f => `A spooky spotlight falls on ${f.locator}. What does it reveal?`, hint: f => `Name the item, not the room.` },
  { id: "count-lock", kind: "count", prompt: f => `Count the ${f.label} at ${f.locator}. Enter the number.`, hint: f => `Count only the ${f.label}.` },
  { id: "count-echo", kind: "count", prompt: f => `How many ${f.label} can you see at ${f.locator}?`, hint: f => `Check the whole group at ${f.locator}.` },
  { id: "count-key", kind: "count", prompt: f => `The ${f.label} at ${f.locator} hold a numerical key. What is it?`, hint: f => `The key is their count.` },
  { id: "count-shadow", kind: "count", prompt: f => `Count every ${f.label} near ${f.locator}.`, hint: f => `Enter digits only.` },
  { id: "color-lock", kind: "color", prompt: f => `What color is the ${f.label} at ${f.locator}?`, hint: f => `Look at the ${f.label} itself.` },
  { id: "color-echo", kind: "color", prompt: f => `The ${f.label} at ${f.locator} carries a color clue. Name it.`, hint: f => `Use one color word.` },
  { id: "color-focus", kind: "color", prompt: f => `Inspect the ${f.label} at ${f.locator}. Which color unlocks this clue?`, hint: f => `Answer with its main color.` },
  { id: "color-shadow", kind: "color", prompt: f => `A shadow points to the ${f.label} at ${f.locator}. What color do you see?`, hint: f => `Use the host-confirmed color.` },
  { id: "text-lock", kind: "text", prompt: f => `Read the word on the ${f.label} at ${f.locator}. Enter it.`, hint: f => `Look for visible text on the ${f.label}.` },
  { id: "text-echo", kind: "text", prompt: f => `Which word is written on the ${f.label} at ${f.locator}?`, hint: f => `Copy the word, ignoring case.` },
  { id: "text-focus", kind: "text", prompt: f => `The ${f.label} at ${f.locator} has a written clue. What word is it?`, hint: f => `It is on the object itself.` },
  { id: "text-shadow", kind: "text", prompt: f => `Find the ${f.label} at ${f.locator} and enter its visible word.`, hint: f => `Read, then type the word.` },
  { id: "object-guardian", kind: "object", prompt: f => `A guardian stands at ${f.locator}. Name the object.`, hint: f => `Look at that exact place.` },
  { id: "object-trail", kind: "object", prompt: f => `Follow the trail to ${f.locator}. What object ends it?`, hint: f => `The answer is an object name.` },
  { id: "count-guardian", kind: "count", prompt: f => `The ${f.label} at ${f.locator} guard a number. Count them.`, hint: f => `Count each one once.` },
  { id: "count-trail", kind: "count", prompt: f => `Follow the trail to the ${f.label} at ${f.locator}. How many?`, hint: f => `Enter a whole number.` },
  { id: "color-guardian", kind: "color", prompt: f => `The ${f.label} at ${f.locator} guard a color. Which one?`, hint: f => `Use the most visible color.` },
  { id: "color-trail", kind: "color", prompt: f => `Follow the trail to the ${f.label} at ${f.locator}. Name its color.`, hint: f => `A single color word opens the lock.` },
  { id: "text-guardian", kind: "text", prompt: f => `The ${f.label} at ${f.locator} guard a written word. Enter it.`, hint: f => `Read the object itself.` },
  { id: "text-trail", kind: "text", prompt: f => `Follow the trail to the ${f.label} at ${f.locator}. What word is shown?`, hint: f => `Use the visible word.` },
];

export function buildPuzzle(fact: Fact, template: Template, ordinal: number): Puzzle {
  return {
    id: `p${ordinal + 1}`,
    roomId: fact.roomId,
    templateId: template.id,
    prompt: template.prompt(fact),
    answer: fact.value,
    hints: [template.hint(fact), `Check ${fact.locator}; the host can help if it has changed.`],
    factIds: [fact.id],
  };
}
