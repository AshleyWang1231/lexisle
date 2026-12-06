import { getContentPack, getPackForLesson, type LessonPack } from "./content";

export type StageState = "locked" | "current" | "cleared";

export type StageView = {
  lesson: LessonPack;
  state: StageState;
  readingDone: boolean;
  spellingDone: boolean;
  gamesPassed: number;
  gamesRequired: number;
};

type ProgressMap = Record<
  string,
  {
    passedAt: Date | string | null;
    readingDone: boolean;
    spellingDone: boolean;
    activitiesJson?: string;
  }
>;

/** Sequential unlock within one island: stage 1 open; N opens when N-1 cleared. */
export function buildIslandStages(
  progressByLesson: ProgressMap,
  islandKey = "island-1",
): StageView[] {
  const lessons = [...getContentPack(islandKey).lessons].sort((a, b) => a.order - b.order);
  let previousCleared = true;
  let currentAssigned = false;

  return lessons.map((lesson) => {
    const p = progressByLesson[lesson.id];
    const cleared = !!p?.passedAt;
    const activities = JSON.parse(p?.activitiesJson || "{}") as Record<
      string,
      { passed?: boolean }
    >;
    const required = lesson.games.filter((g) => g.required);
    const gamesPassed = required.filter((g) => activities[g.templateId]?.passed).length;

    let state: StageState;
    if (cleared) {
      state = "cleared";
    } else if (!previousCleared) {
      state = "locked";
    } else if (!currentAssigned) {
      state = "current";
      currentAssigned = true;
    } else {
      state = "locked";
    }

    previousCleared = cleared;
    return {
      lesson,
      state,
      readingDone: !!p?.readingDone,
      spellingDone: !!p?.spellingDone,
      gamesPassed,
      gamesRequired: required.length,
    };
  });
}

/** @deprecated use buildIslandStages */
export const buildIsland1Stages = (progress: ProgressMap) =>
  buildIslandStages(progress, "island-1");

export function isLessonUnlocked(
  lessonId: string,
  progressByLesson: Record<
    string,
    {
      passedAt?: Date | string | null;
      readingDone?: boolean;
      spellingDone?: boolean;
      activitiesJson?: string | null;
    }
  >,
): boolean {
  const pack = getPackForLesson(lessonId);
  if (!pack) return false;

  const normalized: ProgressMap = {};
  for (const [id, p] of Object.entries(progressByLesson)) {
    normalized[id] = {
      passedAt: p.passedAt ?? null,
      readingDone: !!p.readingDone,
      spellingDone: !!p.spellingDone,
      activitiesJson: p.activitiesJson ?? undefined,
    };
  }
  const stages = buildIslandStages(normalized, pack.island.id);
  const stage = stages.find((s) => s.lesson.id === lessonId);
  return !!stage && stage.state !== "locked";
}

export function nextPlayableGame(
  lesson: LessonPack,
  activities: Record<string, { passed?: boolean }>,
): string | null {
  const next = lesson.games.find((g) => g.required && !activities[g.templateId]?.passed);
  return next?.templateId ?? lesson.games[0]?.templateId ?? null;
}
