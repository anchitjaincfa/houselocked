import { NextResponse } from "next/server";
import { demoState } from "@/lib/game/demo";
export async function GET() {
  return NextResponse.json(demoState(), { headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
}
