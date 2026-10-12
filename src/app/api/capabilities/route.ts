import { NextResponse } from "next/server";
import { templates } from "@/lib/game/templates";

export const dynamic = "force-dynamic";
export async function GET() {
  // Do not advertise an unverified live path. This release has no durable backend adapter.
  return NextResponse.json({ mode: "demo", persistence: false, storage: false, vision: false,
    templateCount: templates.length, demoPlayable: true,
    reason: "Live game creation requires configured durable storage and a verified vision provider." },
    { headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
}
