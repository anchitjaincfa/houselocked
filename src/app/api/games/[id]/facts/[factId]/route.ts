import type { NextRequest } from "next/server";
import { z } from "zod";
import { hostGame, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { error, json } from "@/lib/server/http";
type Context = { params: Promise<{ id: string; factId: string }> };
const schema = z.object({ roomId: z.string().min(1).max(40).optional(), roomName: z.string().min(1).max(60).optional(),
  kind: z.enum(["object","count","color","text"]).optional(), label: z.string().min(1).max(60).optional(),
  value: z.string().max(80).optional(), locator: z.string().max(120).optional(),
  fixed: z.boolean().optional(), sensitive: z.boolean().optional(), offLimits: z.boolean().optional(),
  hazard: z.boolean().optional(), confirmed: z.boolean().optional() });
export async function PATCH(request: NextRequest, context: Context) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const { id, factId } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("invalid_fact", "Invalid fact update.", 400);
  const old = await db()`SELECT * FROM houselocked.facts WHERE id=${factId} AND game_id=${id}`;
  if (!old.length) return error("unknown_fact", "Fact not found.", 404);
  const f = parsed.data;
  const confirmed = f.confirmed === true && !((f.sensitive ?? old[0].sensitive) || (f.offLimits ?? old[0].off_limits) || (f.hazard ?? old[0].hazard));
  await db()`UPDATE houselocked.facts SET room_id=${f.roomId ?? old[0].room_id},room_name=${f.roomName ?? old[0].room_name},
    kind=${f.kind ?? old[0].kind},label=${f.label ?? old[0].label},value=${f.value ?? old[0].value},locator=${f.locator ?? old[0].locator},
    fixed=${f.fixed ?? old[0].fixed},sensitive=${f.sensitive ?? old[0].sensitive},off_limits=${f.offLimits ?? old[0].off_limits},
    hazard=${f.hazard ?? old[0].hazard},confirmed=${confirmed},updated_at=now() WHERE id=${factId} AND game_id=${id}`;
  return json({ factId, confirmed });
}

export async function DELETE(request: NextRequest, context: Context) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  const { id, factId } = await context.params;
  if (!(await hostGame(request,id))) return error("forbidden", "Host link is invalid.", 403);
  const removed = await db()`DELETE FROM houselocked.facts WHERE id=${factId} AND game_id=${id} RETURNING id`;
  if (!removed.length) return error("unknown_fact", "Fact not found.", 404);
  return json({ deleted: true });
}
