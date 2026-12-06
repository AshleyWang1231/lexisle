/**
 * LexIsle SM-2 style spaced repetition (original implementation).
 * Quality: 0–5 (Anki-style). Interval in days. Ease factor starts at 2.5.
 */

export type SrsCardState = {
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  dueAt: string; // ISO
};

export function createCard(now = new Date()): SrsCardState {
  return {
    repetitions: 0,
    easeFactor: 2.5,
    intervalDays: 0,
    dueAt: now.toISOString(),
  };
}

/** Clamp EF to >= 1.3 per SM-2. */
function nextEase(ef: number, q: number): number {
  const next = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  return Math.max(1.3, next);
}

/**
 * Apply a review quality (0–5) and return updated card state.
 * q < 3 resets the learning streak (repetitions → 0, short interval).
 */
export function review(
  card: SrsCardState,
  quality: number,
  now = new Date(),
): SrsCardState {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  let { repetitions, easeFactor, intervalDays } = card;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 6;
    else intervalDays = Math.round(intervalDays * easeFactor);
    repetitions += 1;
  }

  easeFactor = nextEase(easeFactor, q);
  const due = new Date(now.getTime() + intervalDays * 86_400_000);
  return {
    repetitions,
    easeFactor,
    intervalDays,
    dueAt: due.toISOString(),
  };
}

export function isDue(card: SrsCardState, now = new Date()): boolean {
  return new Date(card.dueAt).getTime() <= now.getTime();
}

/** Self-check: failed then recovered card stays valid. */
export function selfCheck(): void {
  let c = createCard(new Date("2026-01-01T00:00:00Z"));
  c = review(c, 5, new Date("2026-01-01T00:00:00Z"));
  if (c.intervalDays !== 1 || c.repetitions !== 1) throw new Error("after first pass");
  c = review(c, 5, new Date(c.dueAt));
  if (c.intervalDays !== 6) throw new Error("after second pass");
  c = review(c, 2, new Date(c.dueAt));
  if (c.repetitions !== 0 || c.intervalDays !== 1) throw new Error("after fail");
}
