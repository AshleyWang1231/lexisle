import {
  getContentPack,
  getLesson,
  getPackForLesson,
  READING_TEMPLATES,
  SPELLING_TEMPLATES,
} from "./content";
import { isLessonUnlocked, nextPlayableGame } from "./course";
import { createCard, review } from "./srs/sm2";

const KEY = "lexisle-static-demo-v1";

export type DemoUser = {
  id: string;
  role: "student" | "teacher";
  name: string;
  displayName: string;
  pearls: number;
  avatarColor: string;
  avatarShape: string;
  minutesSpent: number;
};

type LessonProgress = {
  lessonId: string;
  activitiesJson: string;
  readingDone: boolean;
  spellingDone: boolean;
  passedAt: string | null;
};

type SrsCard = {
  id: string;
  orthography: string;
  skillTag: string;
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  dueAt: string;
};

type DemoState = {
  user: DemoUser | null;
  progress: Record<string, LessonProgress>;
  srs: SrsCard[];
  harborDone: { reading: boolean; spelling: boolean };
};

function empty(): DemoState {
  return {
    user: null,
    progress: {},
    srs: [],
    harborDone: { reading: false, spelling: false },
  };
}

function load(): DemoState {
  if (typeof window === "undefined") return empty();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    return { ...empty(), ...JSON.parse(raw) } as DemoState;
  } catch {
    return empty();
  }
}

function save(state: DemoState) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function demoLogin(role: "student" | "teacher"): DemoUser {
  const state = load();
  const user: DemoUser =
    role === "teacher"
      ? {
          id: "demo-teacher",
          role: "teacher",
          name: "Demo Teacher",
          displayName: "Ms. Harbor",
          pearls: 0,
          avatarColor: "#0f5c6e",
          avatarShape: "lighthouse",
          minutesSpent: 0,
        }
      : {
          id: "demo-student",
          role: "student",
          name: "Demo Student",
          displayName: "Sam Shell",
          pearls: 5,
          avatarColor: "#e07a5f",
          avatarShape: "shell",
          minutesSpent: 0,
        };
  state.user = user;
  save(state);
  return user;
}

export function demoLogout() {
  const state = load();
  state.user = null;
  save(state);
}

export function demoMe() {
  const state = load();
  if (!state.user) return { user: null };
  const dueCount = state.srs.filter((c) => new Date(c.dueAt) <= new Date()).length;
  return {
    user: {
      ...state.user,
      dueCount,
      targetCount: 0,
    },
  };
}

export function demoMap() {
  const state = load();
  if (!state.user || state.user.role !== "student") {
    return { error: "Login required", status: 401 as const };
  }
  return {
    progressByLesson: state.progress,
    pearls: state.user.pearls,
    user: state.user,
  };
}

export function demoUnlock(lessonId: string) {
  const state = load();
  if (!state.user) return { error: "Login required", status: 401 as const };
  const unlocked = isLessonUnlocked(lessonId, state.progress);
  const lesson = getLesson(lessonId);
  const row = state.progress[lessonId];
  const activities = JSON.parse(row?.activitiesJson || "{}") as Record<
    string,
    { score?: number; passed?: boolean }
  >;
  return {
    unlocked,
    nextGame: lesson ? nextPlayableGame(lesson, activities) : null,
    cleared: !!row?.passedAt,
    activities,
    readingDone: !!row?.readingDone,
    spellingDone: !!row?.spellingDone,
    pearls: state.user.pearls,
    user: state.user,
  };
}

function upsertSrs(
  state: DemoState,
  words: string[],
  skillTag: string,
  quality?: number,
) {
  for (const raw of words) {
    const orthography = raw.trim().toLowerCase();
    if (!orthography) continue;
    const existing = state.srs.find(
      (c) => c.orthography === orthography && c.skillTag === skillTag,
    );
    if (!existing) {
      const fresh = createCard();
      const next = quality === undefined ? fresh : review(fresh, quality);
      state.srs.push({
        id: `srs-${orthography}-${skillTag}`,
        orthography,
        skillTag,
        repetitions: next.repetitions,
        easeFactor: next.easeFactor,
        intervalDays: next.intervalDays,
        dueAt: next.dueAt,
      });
    } else if (quality !== undefined) {
      const next = review(
        {
          repetitions: existing.repetitions,
          easeFactor: existing.easeFactor,
          intervalDays: existing.intervalDays,
          dueAt: existing.dueAt,
        },
        quality,
      );
      existing.repetitions = next.repetitions;
      existing.easeFactor = next.easeFactor;
      existing.intervalDays = next.intervalDays;
      existing.dueAt = next.dueAt;
    }
  }
}

export function demoGameComplete(body: {
  lessonId?: string | null;
  templateId: string;
  score: number;
  maxScore?: number;
  durationSec?: number;
  itemResults?: { word?: string; correct: boolean }[];
  source?: string;
}) {
  const state = load();
  if (!state.user) return { error: "Login required", status: 401 as const };

  const pack =
    (body.lessonId ? getPackForLesson(body.lessonId) : undefined) ?? getContentPack();
  const passed = body.score >= pack.passRule.minScore;
  const itemResults = body.itemResults ?? [];
  const minutes = Math.max(1, Math.ceil((body.durationSec ?? 60) / 60));
  state.user.minutesSpent += minutes;

  for (const item of itemResults) {
    if (!item.word) continue;
    const skill = SPELLING_TEMPLATES.has(body.templateId) ? "spelling" : "reading";
    upsertSrs(state, [item.word], skill, item.correct ? 4 : 1);
  }

  let lessonPassed = false;
  let nextGame: string | null = null;
  const activitiesOut: Record<string, { score: number; passed: boolean }> = {};

  if (body.lessonId && body.source !== "practice") {
    const lesson = getLesson(body.lessonId);
    const prev = state.progress[body.lessonId] ?? {
      lessonId: body.lessonId,
      activitiesJson: "{}",
      readingDone: false,
      spellingDone: false,
      passedAt: null,
    };
    const activities = JSON.parse(prev.activitiesJson || "{}") as Record<
      string,
      { score: number; passed: boolean }
    >;
    const old = activities[body.templateId];
    if (!old || body.score >= old.score) {
      activities[body.templateId] = { score: body.score, passed };
    }
    Object.assign(activitiesOut, activities);

    let readingDone = prev.readingDone;
    let spellingDone = prev.spellingDone;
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
    const wasCleared = !!prev.passedAt;
    state.progress[body.lessonId] = {
      lessonId: body.lessonId,
      activitiesJson: JSON.stringify(activities),
      readingDone,
      spellingDone,
      passedAt: allPassed ? prev.passedAt ?? new Date().toISOString() : prev.passedAt,
    };
    if (passed) state.user.pearls += 2;
    if (allPassed && !wasCleared) state.user.pearls += 10;
    lessonPassed = allPassed;
    if (lesson && !allPassed) nextGame = nextPlayableGame(lesson, activities);
  } else if (passed) {
    state.user.pearls += 1;
  }

  save(state);
  return {
    passed,
    lessonPassed,
    activities: activitiesOut,
    pearls: state.user.pearls,
    nextGame,
  };
}

export function demoHarborSubmit(body: {
  track: string;
  results: { answer: string; correct: boolean; mapsToLesson: string }[];
  islandId?: string;
}) {
  const state = load();
  if (!state.user || state.user.role !== "student") {
    return { error: "Student login required", status: 401 as const };
  }
  const pack = getContentPack(body.islandId ?? "island-1");
  const track = body.track === "spelling" ? "spelling" : "reading";
  const results = body.results ?? [];
  const score = results.filter((r) => r.correct).length;
  const maxScore =
    track === "reading"
      ? pack.harborCheck.readingItems.length
      : pack.harborCheck.spellingItems.length;

  for (const r of results) {
    upsertSrs(state, [r.answer], track, r.correct ? 3 : 1);
  }
  state.harborDone[track] = true;
  save(state);
  return {
    ok: true,
    score,
    maxScore,
    errors: results.filter((r) => !r.correct).length,
    targets: null,
    bothComplete: state.harborDone.reading && state.harborDone.spelling,
  };
}

export function demoDueCards() {
  const state = load();
  if (!state.user) return { cards: [] };
  const now = new Date();
  return {
    cards: state.srs
      .filter((c) => new Date(c.dueAt) <= now)
      .map((c) => ({ id: c.id, orthography: c.orthography, skillTag: c.skillTag })),
  };
}

export function demoSaveAvatar(avatarColor: string, avatarShape: string) {
  const state = load();
  if (!state.user) return { error: "Login required", status: 401 as const };
  state.user.avatarColor = avatarColor;
  state.user.avatarShape = avatarShape;
  save(state);
  return { ok: true, user: state.user };
}

export function demoTeacherSummary() {
  const state = load();
  if (!state.user || state.user.role !== "teacher") {
    return { error: "Teacher login required", status: 401 as const };
  }
  // ponytail: static Pages preview shows one seeded student row; real desk needs SQLite
  const student = {
    id: "demo-student",
    displayName: "Sam Shell",
    pearls: 5,
    minutesSpent: 0,
    lessonsPassed: Object.values(state.progress).filter((p) => p.passedAt).length,
    lessonsStarted: Object.keys(state.progress).length,
    activitiesCompleted: Object.values(state.progress).reduce((n, p) => {
      return n + Object.keys(JSON.parse(p.activitiesJson || "{}")).length;
    }, 0),
    srsDue: 0,
    targets: [] as { lessonId: string; track: string; title: string }[],
    lastHarbor: null as { track: string; score: number; maxScore: number } | null,
  };
  return { className: "Coral Cove Demo Class (static)", students: [student] };
}

export function demoImportWords(payload?: {
  text?: string;
  preview?: boolean;
  name?: string;
}) {
  const lines = (payload?.text || "")
    .trim()
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !/^word[,;\t]/i.test(l));
  const words = lines
    .map((l) => l.split(/[,;\t]/)[0]?.trim())
    .filter(Boolean)
    .map((word) => ({ word: word! }));
  if (payload?.preview) {
    return { ok: true, count: words.length, preview: words.slice(0, 8) };
  }
  return {
    ok: true,
    message: "Static demo — word import is disabled on GitHub Pages (progress is local only).",
    count: words.length,
    seededStudents: 0,
  };
}
