import { readdirSync, readFileSync } from "fs";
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

const PACK_DIR = path.join(process.cwd(), "content/packs");
let cachedPacks: ContentPack[] | null = null;

function loadAllPacks(): ContentPack[] {
  if (cachedPacks) return cachedPacks;
  const files = readdirSync(PACK_DIR)
    .filter((f) => f.endsWith("-content-pack.json"))
    .sort();
  cachedPacks = files.map(
    (f) => JSON.parse(readFileSync(path.join(PACK_DIR, f), "utf8")) as ContentPack,
  );
  cachedPacks.sort((a, b) => a.island.order - b.island.order);
  return cachedPacks;
}

/** All island content packs, ordered by island.order. */
export function getAllPacks(): ContentPack[] {
  return loadAllPacks();
}

/** Default = Island 1 (backward compatible). Pass island id/slug/order key to select. */
export function getContentPack(islandKey = "island-1"): ContentPack {
  const packs = loadAllPacks();
  const found =
    packs.find(
      (p) =>
        p.island.id === islandKey ||
        p.island.slug === islandKey ||
        p.packId === islandKey,
    ) ?? packs.find((p) => p.island.id === "island-1");
  if (!found) throw new Error(`No content pack for ${islandKey}`);
  return found;
}

export function getPackForLesson(lessonId: string): ContentPack | undefined {
  return loadAllPacks().find((p) => p.lessons.some((l) => l.id === lessonId));
}

export function getLesson(lessonId: string): LessonPack | undefined {
  for (const pack of loadAllPacks()) {
    const lesson = pack.lessons.find((l) => l.id === lessonId);
    if (lesson) return lesson;
  }
  return undefined;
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
