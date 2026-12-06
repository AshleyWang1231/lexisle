import { prisma } from "./db";
import {
  getContentPack,
  getLesson,
  getPackForLesson,
  READING_TEMPLATES,
  SPELLING_TEMPLATES,
} from "./content";
import { createCard, review } from "./srs/sm2";

export async function awardPearls(studentId: string, amount: number) {
  return prisma.user.update({
    where: { id: studentId },
    data: { pearls: { increment: amount } },
  });
}

export async function addMinutes(studentId: string, minutes: number) {
  if (minutes <= 0) return;
  await prisma.user.update({
    where: { id: studentId },
    data: { minutesSpent: { increment: minutes } },
  });
}

export async function upsertSrsFromWords(
  studentId: string,
  words: string[],
  skillTag: string,
  source: string,
  sourceRef?: string,
  quality?: number,
) {
  for (const raw of words) {
    const orthography = raw.trim().toLowerCase();
    if (!orthography) continue;
    const existing = await prisma.srsCard.findUnique({
      where: {
        studentId_orthography_skillTag: { studentId, orthography, skillTag },
      },
    });
    if (!existing) {
      const fresh = createCard();
      const next =
        quality === undefined ? fresh : review(fresh, quality);
      await prisma.srsCard.create({
        data: {
          studentId,
          orthography,
          skillTag,
          source,
          sourceRef,
          repetitions: next.repetitions,
          easeFactor: next.easeFactor,
          intervalDays: next.intervalDays,
          dueAt: new Date(next.dueAt),
          state: next.repetitions > 0 ? "learning" : "new",
        },
      });
    } else if (quality !== undefined) {
      const next = review(
        {
          repetitions: existing.repetitions,
          easeFactor: existing.easeFactor,
          intervalDays: existing.intervalDays,
          dueAt: existing.dueAt.toISOString(),
        },
        quality,
      );
      await prisma.srsCard.update({
        where: { id: existing.id },
        data: {
          repetitions: next.repetitions,
          easeFactor: next.easeFactor,
          intervalDays: next.intervalDays,
          dueAt: new Date(next.dueAt),
          lapses: quality < 3 ? { increment: 1 } : undefined,
          state: quality < 3 ? "relearning" : "review",
        },
      });
    }
  }
}

type ItemResult = { word?: string; correct: boolean };

export async function recordActivityAttempt(opts: {
  studentId: string;
  lessonId?: string | null;
  templateId: string;
  score: number;
  maxScore?: number;
  durationSec?: number;
  itemResults: ItemResult[];
  source?: string;
}) {
  const maxScore = opts.maxScore ?? 10;
  const pack =
    (opts.lessonId ? getPackForLesson(opts.lessonId) : undefined) ??
    getContentPack();
  const passed = opts.score >= pack.passRule.minScore;

  await prisma.activityAttempt.create({
    data: {
      studentId: opts.studentId,
      lessonId: opts.lessonId ?? null,
      templateId: opts.templateId,
      score: opts.score,
      maxScore,
      durationSec: opts.durationSec ?? 0,
      itemResults: JSON.stringify(opts.itemResults),
      source: opts.source ?? "lesson",
    },
  });

  await addMinutes(opts.studentId, Math.max(1, Math.ceil((opts.durationSec ?? 60) / 60)));

  for (const item of opts.itemResults) {
    if (!item.word) continue;
    const skill = SPELLING_TEMPLATES.has(opts.templateId) ? "spelling" : "reading";
    await upsertSrsFromWords(
      opts.studentId,
      [item.word],
      skill,
      opts.source ?? "lesson",
      opts.lessonId ?? undefined,
      item.correct ? 4 : 1,
    );
  }

  if (opts.lessonId && opts.source !== "practice") {
    const lesson = getLesson(opts.lessonId);
    const progress = await prisma.lessonProgress.upsert({
      where: {
        studentId_lessonId: {
          studentId: opts.studentId,
          lessonId: opts.lessonId,
        },
      },
      create: {
        studentId: opts.studentId,
        lessonId: opts.lessonId,
        activitiesJson: "{}",
      },
      update: {},
    });

    const activities = JSON.parse(progress.activitiesJson || "{}") as Record<
      string,
      { score: number; passed: boolean }
    >;
    const prev = activities[opts.templateId];
    if (!prev || opts.score >= prev.score) {
      activities[opts.templateId] = { score: opts.score, passed };
    }

    let readingDone = progress.readingDone;
    let spellingDone = progress.spellingDone;
    if (lesson) {
      const readingGames = lesson.games.filter(
        (g) => g.required && READING_TEMPLATES.has(g.templateId),
      );
      const spellingGames = lesson.games.filter(
        (g) => g.required && SPELLING_TEMPLATES.has(g.templateId),
      );
      readingDone =
        readingGames.length === 0 ||
        readingGames.every((g) => activities[g.templateId]?.passed);
      spellingDone =
        spellingGames.length === 0 ||
        spellingGames.every((g) => activities[g.templateId]?.passed);
    }

    const allPassed = readingDone && spellingDone;
    const updated = await prisma.lessonProgress.update({
      where: { id: progress.id },
      data: {
        activitiesJson: JSON.stringify(activities),
        readingDone,
        spellingDone,
        passedAt: allPassed ? progress.passedAt ?? new Date() : progress.passedAt,
      },
    });

    if (passed) await awardPearls(opts.studentId, 2);
    if (allPassed && !progress.passedAt) {
      await awardPearls(opts.studentId, 10);
      await prisma.target.updateMany({
        where: {
          studentId: opts.studentId,
          lessonId: opts.lessonId,
          status: "active",
        },
        data: { status: "cleared" },
      });
    }

    return { passed, lessonPassed: !!updated.passedAt || allPassed, activities };
  }

  if (passed) await awardPearls(opts.studentId, 1);
  return { passed, lessonPassed: false, activities: {} };
}

export async function assignTargetsFromErrors(
  studentId: string,
  errors: { mapsToLesson: string; track: string }[],
  islandKey = "island-1",
) {
  const firstLesson = errors[0]?.mapsToLesson;
  const pack =
    (firstLesson ? getPackForLesson(firstLesson) : undefined) ??
    getContentPack(islandKey);
  const reading: string[] = [];
  const spelling: string[] = [];
  for (const e of errors) {
    if (e.track === "reading" && !reading.includes(e.mapsToLesson)) {
      reading.push(e.mapsToLesson);
    }
    if (e.track === "spelling" && !spelling.includes(e.mapsToLesson)) {
      spelling.push(e.mapsToLesson);
    }
  }
  const rTargets = reading.slice(0, pack.harborCheck.readingTargetCount);
  const sTargets = spelling.slice(0, pack.harborCheck.spellingTargetCount);

  // If few errors, fill with early lessons so the loop is playable
  const lessonIds = pack.lessons.map((l) => l.id);
  while (rTargets.length < Math.min(3, pack.harborCheck.readingTargetCount)) {
    const next = lessonIds.find((id) => !rTargets.includes(id));
    if (!next) break;
    rTargets.push(next);
  }
  while (sTargets.length < Math.min(3, pack.harborCheck.spellingTargetCount)) {
    const next = lessonIds.find((id) => !sTargets.includes(id));
    if (!next) break;
    sTargets.push(next);
  }

  await prisma.target.deleteMany({
    where: { studentId, status: "active" },
  });

  for (const lessonId of rTargets) {
    await prisma.target.upsert({
      where: {
        studentId_lessonId_track: { studentId, lessonId, track: "reading" },
      },
      create: { studentId, lessonId, track: "reading", status: "active" },
      update: { status: "active" },
    });
  }
  for (const lessonId of sTargets) {
    await prisma.target.upsert({
      where: {
        studentId_lessonId_track: { studentId, lessonId, track: "spelling" },
      },
      create: { studentId, lessonId, track: "spelling", status: "active" },
      update: { status: "active" },
    });
  }

  return { reading: rTargets, spelling: sTargets };
}
