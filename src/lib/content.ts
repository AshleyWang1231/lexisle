import { readFileSync } from "fs";
import path from "path";

export type StrategyCard = { id: string; title: string; body: string };
export type LessonGame = { templateId: string; required: boolean };
export type LessonPack = {
  id: string;
  slug: string;
  title: string;
  order: number;
  skillTags: string[];
  trackBits: string[];
  strategy: { cards: StrategyCard[] };
  wordSet: {
    graphemes: string[];
    words: string[];
    phonemes: string[];
    tricky?: boolean;
  };
  games: LessonGame[];
};

export type HarborReadingItem = {
  prompt: string;
  choices: string[];
  answer: string;
  mapsToLesson: string;
};
export type HarborSpellingItem = {
  promptAudioHint: string;
  answer: string;
  mapsToLesson: string;
};

export type ContentPack = {
  packId: string;
  version: number;
  island: {
    id: string;
    slug: string;
    title: string;
    order: number;
    band: string;
  };
  passRule: { minScore: number; scale: number };
  lessons: LessonPack[];
  harborCheck: {
    readingItems: HarborReadingItem[];
    spellingItems: HarborSpellingItem[];
    stopAfterErrors: number;
    readingTargetCount: number;
    spellingTargetCount: number;
  };
  templates: string[];
};

let cached: ContentPack | null = null;

export function getContentPack(): ContentPack {
  if (cached) return cached;
  const file = path.join(process.cwd(), "content/packs/island-1-content-pack.json");
  cached = JSON.parse(readFileSync(file, "utf8")) as ContentPack;
  return cached;
}

export function getLesson(lessonId: string): LessonPack | undefined {
  return getContentPack().lessons.find((l) => l.id === lessonId);
}

export const TEMPLATE_TITLES: Record<string, string> = {
  "echo-shells": "Echo Shells",
  "blend-wheel": "Blend Wheel",
  "flash-tide": "Flash Tide",
  "sound-fill": "Sound Fill",
  "spell-surge": "Spell Surge",
};

export const READING_TEMPLATES = new Set([
  "echo-shells",
  "blend-wheel",
  "flash-tide",
]);
export const SPELLING_TEMPLATES = new Set(["sound-fill", "spell-surge"]);
