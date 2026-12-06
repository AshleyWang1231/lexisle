import { NextRequest, NextResponse } from "next/server";
import {
  getAllPacks,
  getContentPack,
  getPackForLesson,
} from "@/lib/content";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const island = searchParams.get("island");
  const lesson = searchParams.get("lesson");
  const all = searchParams.get("all");

  if (all === "1" || all === "true") {
    const packs = getAllPacks();
    return NextResponse.json({
      packs,
      islands: packs.map((p) => p.island),
    });
  }

  if (lesson) {
    const pack = getPackForLesson(lesson);
    if (!pack) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }
    return NextResponse.json(pack);
  }

  // ponytail: default remains Island 1 so existing Harbor Check clients keep working
  return NextResponse.json(getContentPack(island ?? "island-1"));
}
