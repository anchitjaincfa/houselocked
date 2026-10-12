import { get } from "@vercel/blob";
import { generateText, Output } from "ai";
import { z } from "zod";

const suggestion = z.object({
  room: z.string().min(1).max(60),
  objects: z.array(z.object({
    kind: z.enum(["object", "count", "color", "text"]),
    label: z.string().min(1).max(60), value: z.string().max(80), locator: z.string().max(120),
    sensitive: z.boolean(), hazard: z.boolean(), fixed: z.boolean(),
  })).max(15),
}).strict();
export type VisionSuggestion = z.infer<typeof suggestion>;
export function visionConfigured() { return !!(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN); }
export async function analyzePrivatePhoto(blobUrl: string): Promise<VisionSuggestion> {
  if (!visionConfigured()) throw new Error("Vision credentials unavailable");
  const result = await get(blobUrl, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200) throw new Error("Photo unavailable");
  const bytes = new Uint8Array(await new Response(result.stream).arrayBuffer());
  const response = await generateText({
    model: process.env.VISION_MODEL || "google/gemini-2.5-flash",
    output: Output.object({ schema: suggestion }),
    messages: [{ role: "user", content: [
      { type: "text", text: "Describe only visible, stable room and object facts for a physical home puzzle. Do not identify people or transcribe text from mail, documents, screens, or addresses. Return room and at most 15 objects. Mark faces, personal documents, mail, addresses and screens sensitive. Mark stoves, knives, medicine, chemicals, tools, stairs, balconies, sockets, firearms and heavy furniture hazardous. Do not guess counts or text that are unclear. Locators must be short spatial descriptions. These are suggestions; a host will confirm every fact." },
      { type: "image", image: bytes, mediaType: "image/jpeg" },
    ] }],
    timeout: 20000, maxRetries: 1,
  });
  return suggestion.parse(response.output);
}
