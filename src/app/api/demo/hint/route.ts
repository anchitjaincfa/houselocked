import { NextRequest, NextResponse } from "next/server";
import { demoHint } from "@/lib/game/demo";
export async function POST(request: NextRequest) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const { puzzleId, level } = body as Record<string, unknown>;
  if (typeof puzzleId !== "string" || typeof level !== "number")
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const hint = demoHint(puzzleId, level);
  if (!hint) return NextResponse.json({ error: "unknown_hint" }, { status: 404 });
  return NextResponse.json({ hint }, { headers: { "Cache-Control": "private, no-store" } });
}
