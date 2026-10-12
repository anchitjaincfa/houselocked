import type { NextRequest } from "next/server";
import { templates } from "@/lib/game/templates";
import { liveConfigured } from "@/lib/server/db";
import { visionConfigured } from "@/lib/server/vision";
import { json } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const persistence = liveConfigured();
  const visionConfiguredNow = persistence && visionConfigured(request);
  const vision = visionConfiguredNow && process.env.VISION_VERIFIED === "true";
  return json({ mode: vision ? "vision" : persistence ? "manual" : "demo",
    persistence, storage: persistence, vision, visionConfigured: visionConfiguredNow, templateCount: templates.length, demoPlayable: true,
    visionVerified: process.env.VISION_VERIFIED === "true" });
}
