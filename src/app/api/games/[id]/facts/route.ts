import type { NextRequest } from "next/server";
import { z } from "zod";
import { hostGame, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { error, json } from "@/lib/server/http";
type Context = { params: Promise<{ id: string }> };
const factSchema = z.object({ roomId: z.string().min(1).max(40), roomName: z.string().min(1).max(60),
  kind: z.enum(["object","count","color","text"]), label: z.string().min(1).max(60),
  value: z.string().min(1).max(80), locator: z.string().min(1).max(120),
  fixed: z.boolean().default(true), sensitive: z.boolean().default(false),
  offLimits: z.boolean().default(false), hazard: z.boolean().default(false), confirmed: z.boolean().default(false) });
export async function GET(request: NextRequest, context: Context) {
  const { id } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  const facts = await db()`SELECT id,room_id AS "roomId",room_name AS "roomName",kind,label,value,locator,confirmed,sensitive,off_limits AS "offLimits",hazard,fixed,source,photo_id AS "photoId" FROM houselocked.facts WHERE game_id=${id} ORDER BY room_name,label`;
  return json({ facts });
}
export async function POST(request: NextRequest, context: Context) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const { id } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  const parsed = factSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("invalid_fact", "Enter a room, object, value, and locator.", 400);
  const f = parsed.data, factId = crypto.randomUUID();
  await db()`INSERT INTO houselocked.facts (id,game_id,room_id,room_name,kind,label,value,locator,confirmed,sensitive,off_limits,hazard,fixed,source)
    VALUES (${factId},${id},${f.roomId},${f.roomName},${f.kind},${f.label},${f.value},${f.locator},${f.confirmed},${f.sensitive},${f.offLimits},${f.hazard},${f.fixed},'manual')`;
  return json({ factId, ...f, source: "manual" }, 201);
}
