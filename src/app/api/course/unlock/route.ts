import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getLesson } from "@/lib/content";
import { isLessonUnlocked, nextPlayableGame } from "@/lib/course";
import { prisma } from "@/lib/db";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const lessonId = new URL(req.url).searchParams.get("lessonId");
  if (!lessonId) return NextResponse.json({ error: "lessonId required" }, { status: 400 });

  const all = await prisma.lessonProgress.findMany({ where: { studentId: user.id } });
  const by = Object.fromEntries(all.map((p) => [p.lessonId, p]));
  const unlocked = isLessonUnlocked(lessonId, by);
  const lesson = getLesson(lessonId);
  const activities = JSON.parse(by[lessonId]?.activitiesJson || "{}") as Record<
    string,
    { passed?: boolean }
  >;
  return NextResponse.json({
    unlocked,
    nextGame: lesson ? nextPlayableGame(lesson, activities) : null,
    cleared: !!by[lessonId]?.passedAt,
    activities,
    readingDone: !!by[lessonId]?.readingDone,
    spellingDone: !!by[lessonId]?.spellingDone,
    pearls: user.pearls,
    user: {
      id: user.id,
      role: user.role,
      displayName: user.displayName,
      pearls: user.pearls,
    },
  });
}
