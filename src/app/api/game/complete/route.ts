import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getLesson } from "@/lib/content";
import { nextPlayableGame } from "@/lib/course";
import { prisma } from "@/lib/db";
import { recordActivityAttempt } from "@/lib/progress";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const body = await req.json();
  const lessonId = body.lessonId ?? null;
  const result = await recordActivityAttempt({
    studentId: user.id,
    lessonId,
    templateId: body.templateId,
    score: Number(body.score) || 0,
    maxScore: Number(body.maxScore) || 10,
    durationSec: Number(body.durationSec) || 60,
    itemResults: body.itemResults ?? [],
    source: body.source ?? "lesson",
  });

  const refreshed = await prisma.user.findUnique({ where: { id: user.id } });

  let nextGame: string | null = null;
  if (lessonId) {
    const lesson = getLesson(lessonId);
    const progress = await prisma.lessonProgress.findUnique({
      where: { studentId_lessonId: { studentId: user.id, lessonId } },
    });
    const activities = JSON.parse(progress?.activitiesJson || "{}") as Record<
      string,
      { passed?: boolean }
    >;
    if (lesson && !progress?.passedAt) {
      nextGame = nextPlayableGame(lesson, activities);
    }
  }

  return NextResponse.json({
    ...result,
    pearls: refreshed?.pearls ?? user.pearls,
    nextGame,
  });
}
