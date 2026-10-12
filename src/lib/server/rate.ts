import { createHmac } from "node:crypto";
import type { NextRequest } from "next/server";
import { db } from "./db";
function key(value: string) {
  return createHmac("sha256", process.env.DATABASE_URL || "unconfigured").update(value).digest("hex");
}
export async function rateAllowed(request: NextRequest, action: string, limit: number, minutes: number, scope = "", perScope = false) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const id = key(`${action}:${scope}:${perScope ? "" : ip}`);
  const rows = await db()`INSERT INTO houselocked.rate_limits (key_hash,window_start,attempts) VALUES (${id},now(),1)
    ON CONFLICT (key_hash) DO UPDATE SET
      attempts = CASE WHEN houselocked.rate_limits.window_start < now() - (${minutes} * interval '1 minute')
        THEN 1 ELSE houselocked.rate_limits.attempts + 1 END,
      window_start = CASE WHEN houselocked.rate_limits.window_start < now() - (${minutes} * interval '1 minute')
        THEN now() ELSE houselocked.rate_limits.window_start END
    RETURNING attempts`;
  return rows[0].attempts <= limit;
}
