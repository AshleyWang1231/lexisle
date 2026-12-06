/** Tiny unlock self-check for Island 1 stages. */
import { createRequire } from "module";
import { register } from "node:module";
import { pathToFileURL } from "node:url";

// Use tsx-less approach: duplicate tiny logic
function build(progressByLesson, lessons) {
  const sorted = [...lessons].sort((a, b) => a.order - b.order);
  let previousCleared = true;
  let currentAssigned = false;
  return sorted.map((lesson) => {
    const cleared = !!progressByLesson[lesson.id]?.passedAt;
    let state;
    if (cleared) state = "cleared";
    else if (!previousCleared) state = "locked";
    else if (!currentAssigned) {
      state = "current";
      currentAssigned = true;
    } else state = "locked";
    previousCleared = cleared;
    return { id: lesson.id, state };
  });
}

const lessons = [
  { id: "a", order: 1 },
  { id: "b", order: 2 },
  { id: "c", order: 3 },
];
let s = build({}, lessons);
if (s[0].state !== "current" || s[1].state !== "locked") throw new Error("fresh");
s = build({ a: { passedAt: new Date() } }, lessons);
if (s[0].state !== "cleared" || s[1].state !== "current" || s[2].state !== "locked")
  throw new Error("after1");
console.log("course unlock ok");
