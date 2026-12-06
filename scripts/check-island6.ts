/**
 * ponytail: one assert-based check that Island 6 pack + unlock math hold.
 * Ceiling: does not hit DB; upgrade path = Playwright map walk.
 */
import assert from "node:assert/strict";
import { ACTIVE_ISLAND_ID, getContentPack } from "../src/lib/content";
import { buildIslandStages, isLessonUnlocked } from "../src/lib/course";

const pack = getContentPack();
assert.equal(ACTIVE_ISLAND_ID, "island-6");
assert.equal(pack.island.id, "island-6");
assert.equal(pack.island.slug, "tidechoir-cay");
assert.equal(pack.island.band, "long-vowels-patterns-affixes");
assert.equal(pack.passRule.minScore, 8);
assert.equal(pack.lessons.length, 10);
assert.deepEqual(
  pack.lessons.map((l) => l.slug),
  [
    "long-i",
    "long-o",
    "oo-long-u",
    "ie-ei",
    "long-e",
    "homophones",
    "ir-ur",
    "soft-c-g",
    "suffixes-set",
    "tricky-words-8",
  ],
);
assert.deepEqual(
  [...new Set(pack.lessons.flatMap((l) => l.games.map((g) => g.templateId)))].sort(),
  ["blend-wheel", "echo-shells", "flash-tide", "sound-fill", "spell-surge"],
);

const empty = buildIslandStages({});
assert.equal(empty[0].state, "current");
assert.ok(empty.slice(1).every((s) => s.state === "locked"));
assert.equal(isLessonUnlocked("i6-l01", {}), true);
assert.equal(isLessonUnlocked("i6-l02", {}), false);

const afterFirst = buildIslandStages({
  "i6-l01": {
    passedAt: new Date().toISOString(),
    readingDone: true,
    spellingDone: true,
    activitiesJson: "{}",
  },
});
assert.equal(afterFirst[0].state, "cleared");
assert.equal(afterFirst[1].state, "current");
assert.equal(isLessonUnlocked("i6-l02", { "i6-l01": { passedAt: new Date() } }), true);

console.log("island6 ok", pack.island.title, pack.lessons.map((l) => l.title).join(" | "));
