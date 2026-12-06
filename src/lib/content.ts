import pack1 from "../../content/packs/island-1-content-pack.json";
import pack2 from "../../content/packs/island-2-content-pack.json";
import pack6 from "../../content/packs/island-6-content-pack.json";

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

// ponytail: static JSON imports so client + Pages export work (no fs)
const PACKS: ContentPack[] = [pack1, pack2, pack6] as ContentPack[];

export function getAllPacks(): ContentPack[] {
  return [...PACKS].sort((a, b) => a.island.order - b.island.order);
}

/** Default Island 1 for backward-compatible callers. */
export function getContentPack(islandKey = "island-1"): ContentPack {
  const packs = getAllPacks();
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
  return getAllPacks().find((p) => p.lessons.some((l) => l.id === lessonId));
}

export function getLesson(lessonId: string): LessonPack | undefined {
  for (const pack of getAllPacks()) {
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
