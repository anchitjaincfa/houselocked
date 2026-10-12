import { NextRequest, NextResponse } from "next/server";
import { checkDemoAnswer } from "@/lib/game/demo";
export async function POST(request: NextRequest) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const { puzzleId, answer } = body as Record<string, unknown>;
  if (typeof puzzleId !== "string" || typeof answer !== "string" || answer.length > 100)
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const correct = checkDemoAnswer(puzzleId, answer);
  if (correct === null) return NextResponse.json({ error: "unknown_puzzle" }, { status: 404 });
  return NextResponse.json({ correct }, { headers: { "Cache-Control": "private, no-store" } });
}
