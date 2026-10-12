import type { NextRequest } from "next/server";
import { z } from "zod";
import { db, liveConfigured } from "@/lib/server/db";
import { randomToken, sha256, sameOrigin } from "@/lib/server/auth";
import { error, json } from "@/lib/server/http";
import { rateAllowed } from "@/lib/server/rate";
const schema = z.object({ title: z.string().min(1).max(100), consent: z.boolean() });
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return error("bad_origin", "Request origin does not match.", 403);
  if (!liveConfigured()) return error("live_creation_unavailable", "Private photo storage and database are not configured. Try the sample house.", 503);
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return error("invalid_request", "Enter a title and photo-processing consent choice.", 400);
  if (!(await rateAllowed(request, "create", 3, 60)))
    return error("rate_limited", "Try creating another game later.", 429);
  const id = crypto.randomUUID(), token = randomToken();
  await db()`INSERT INTO houselocked.games (id,title,host_hash,consent_at) VALUES
    (${id},${body.data.title},${sha256(token)},${body.data.consent ? new Date() : null})`;
  return json({ gameId: id, hostToken: token, hostLink: `${request.nextUrl.origin}/host/${id}#t=${token}` }, 201);
}
