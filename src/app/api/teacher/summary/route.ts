import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getAllPacks, getLesson } from "@/lib/content";

export async function GET() {
  const user = await getSessionUser();
  if (!user || (user.role !== "teacher" && user.role !== "parent")) {
    return NextResponse.json({ error: "Teacher login required" }, { status: 401 });
  }

  const students = await prisma.user.findMany({
    where: { classId: user.classId ?? undefined, role: "student" },
  });

  const packs = getAllPacks();
  const rows = [];

  for (const s of students) {
    const targets = await prisma.target.findMany({
      where: { studentId: s.id, status: "active" },
    });
    const progress = await prisma.lessonProgress.findMany({
      where: { studentId: s.id },
    });
    const attempts = await prisma.activityAttempt.count({
      where: { studentId: s.id },
    });
    const due = await prisma.srsCard.count({
      where: { studentId: s.id, dueAt: { lte: new Date() } },
    });
    const challenges = await prisma.challengeAttempt.findMany({
      where: { studentId: s.id },
      orderBy: { createdAt: "desc" },
    });

    rows.push({
      id: s.id,
      displayName: s.displayName,
      pearls: s.pearls,
      minutesSpent: s.minutesSpent,
      targets: targets.map((t) => ({
        lessonId: t.lessonId,
        track: t.track,
        title: getLesson(t.lessonId)?.title ?? t.lessonId,
      })),
      lessonsPassed: progress.filter((p) => p.passedAt).length,
      lessonsStarted: progress.length,
      activitiesCompleted: attempts,
      srsDue: due,
      lastHarbor: challenges[0]
        ? {
            track: challenges[0].track,
            score: challenges[0].score,
            maxScore: challenges[0].maxScore,
            at: challenges[0].createdAt,
          }
        : null,
    });
  }

  return NextResponse.json({
    className: "Coral Cove Demo Class",
    islands: packs.map((p) => p.island),
    students: rows,
  });
}
