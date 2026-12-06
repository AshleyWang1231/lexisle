import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getContentPack } from "@/lib/content";
import { prisma } from "@/lib/db";
import { assignTargetsFromErrors, upsertSrsFromWords } from "@/lib/progress";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "student") {
    return NextResponse.json({ error: "Student login required" }, { status: 401 });
  }

  const body = await req.json();
  const track = body.track === "spelling" ? "spelling" : "reading";
  const islandKey =
    typeof body.islandId === "string" && body.islandId
      ? body.islandId
      : "island-1";
  const results: { answer: string; correct: boolean; mapsToLesson: string; prompt?: string }[] =
    body.results ?? [];

  const pack = getContentPack(islandKey);
  const score = results.filter((r) => r.correct).length;
  const errors = results.filter((r) => !r.correct);
  const maxScore =
    track === "reading"
      ? pack.harborCheck.readingItems.length
      : pack.harborCheck.spellingItems.length;

  const prior = await prisma.challengeAttempt.count({
    where: { studentId: user.id, track },
  });

  await prisma.challengeAttempt.create({
    data: {
      studentId: user.id,
      track,
      score,
      maxScore,
      errors: errors.length,
      isBaseline: prior === 0,
      itemResults: JSON.stringify(results),
    },
  });

  for (const r of results) {
    await upsertSrsFromWords(
      user.id,
      [r.answer],
      track,
      "harbor",
      r.mapsToLesson,
      r.correct ? 3 : 1,
    );
  }

  // Only assign targets after both tracks, or after whichever was submitted last with errors
  const readingDone = await prisma.challengeAttempt.findFirst({
    where: { studentId: user.id, track: "reading" },
    orderBy: { createdAt: "desc" },
  });
  const spellingDone = await prisma.challengeAttempt.findFirst({
    where: { studentId: user.id, track: "spelling" },
    orderBy: { createdAt: "desc" },
  });

  let targets = null;
  if (readingDone && spellingDone) {
    const allErrors: { mapsToLesson: string; track: string }[] = [];
    for (const attempt of [readingDone, spellingDone]) {
      const items = JSON.parse(attempt.itemResults) as {
        correct: boolean;
        mapsToLesson: string;
      }[];
      for (const item of items) {
        if (!item.correct) {
          allErrors.push({ mapsToLesson: item.mapsToLesson, track: attempt.track });
        }
      }
    }
    targets = await assignTargetsFromErrors(user.id, allErrors, islandKey);
  }

  return NextResponse.json({
    ok: true,
    score,
    maxScore,
    errors: errors.length,
    targets,
    bothComplete: !!(readingDone && spellingDone),
    islandId: pack.island.id,
  });
}
