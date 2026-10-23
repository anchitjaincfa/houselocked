export type ThemeId = "halloween" | "birthday" | "winter";
export type AgePreset = "family" | "teen" | "adult";
export type Intensity = "gentle" | "classic" | "eerie";
export type GameStyle = { themeId: ThemeId; agePreset: AgePreset; intensity: Intensity };
export const DEFAULT_STYLE: GameStyle = { themeId: "halloween", agePreset: "adult", intensity: "classic" };

export const THEME_PACKS: Record<ThemeId, { name: string; description: string; beats: readonly string[]; finale: string }> = {
  halloween: {
    name: "Haunted house",
    description: "A gentle mystery or an eerie night among familiar rooms.",
    beats: [
      "The house has left a clue in plain sight.",
      "A quiet mystery follows you into this room.",
      "Another secret waits where ordinary things belong.",
      "The trail continues through the familiar.",
    ],
    finale: "The last door opens with symbols gathered along the way.",
  },
  birthday: {
    name: "Birthday surprise",
    description: "Turn familiar rooms into a celebratory treasure trail.",
    beats: [
      "A birthday surprise is hiding in the everyday.",
      "The celebration has another clue for you.",
      "Follow the trail toward the next surprise.",
      "The party mystery continues here.",
    ],
    finale: "Bring the clues together to reveal the final surprise.",
  },
  winter: {
    name: "Winter wonder",
    description: "A cozy indoor quest for a cold day.",
    beats: [
      "A winter secret is tucked among familiar things.",
      "The cozy trail leads into this room.",
      "Another little mystery waits indoors.",
      "Follow the warm trail to the next clue.",
    ],
    finale: "Gather the trail's symbols to finish the winter quest.",
  },
};

const familyTemplates = new Set([
  "object-hunt", "object-first-pair", "object-last-pair", "object-letter-lock",
  "count-hunt", "count-double", "count-complement",
  "color-hunt", "color-first-pair", "color-last-pair", "color-letter-lock",
  "text-transcription", "text-first-pair", "text-last-pair", "text-letter-lock",
]);
const teenExcluded = new Set(["count-roman", "count-clock", "text-caesar"]);
export function templateAllowedForAge(templateId: string, age: AgePreset): boolean {
  if (age === "family") return familyTemplates.has(templateId);
  if (age === "teen") return !teenExcluded.has(templateId);
  return true;
}

export function decoratePrompt(base: string, ordinal: number, final: boolean, style: GameStyle): string {
  const pack = THEME_PACKS[style.themeId];
  let line = final ? pack.finale : pack.beats[ordinal % pack.beats.length];
  if (style.themeId === "halloween") {
    if (style.intensity === "gentle") line = final ? "The friendly mystery ends with the symbols you found." : "A friendly little mystery waits here.";
    if (style.intensity === "eerie") line = final ? "The last lock waits in the hush of the house." : "In the hush of the house, another clue appears.";
  }
  return line + " " + base;
}
