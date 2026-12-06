import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { recordActivityAttempt } from "@/lib/progress";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const body = await req.json();
  const result = await recordActivityAttempt({
    studentId: user.id,
    lessonId: body.lessonId ?? null,
    templateId: body.templateId,
    score: Number(body.score) || 0,
    maxScore: Number(body.maxScore) || 10,
    durationSec: Number(body.durationSec) || 60,
    itemResults: body.itemResults ?? [],
    source: body.source ?? "lesson",
  });

  const refreshed = await (await import("@/lib/db")).prisma.user.findUnique({
    where: { id: user.id },
  });

  return NextResponse.json({
    ...result,
    pearls: refreshed?.pearls ?? user.pearls,
  });
}
