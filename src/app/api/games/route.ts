import { NextResponse } from "next/server";
export async function POST() {
  return NextResponse.json({ error: { code: "live_creation_unavailable",
    message: "Private photo storage, persistence, and vision are not configured. Try the playable sample house." } },
    { status: 503, headers: { "Cache-Control": "private, no-store" } });
}
