/**
 * LexIsle MVP Phaser 3 game stubs — original titles/mechanics only.
 * Scoring scale 0–10, pass >= 8.
 */
import Phaser from "phaser";

export type GameWordSet = {
  words: string[];
  graphemes?: string[];
  phonemes?: string[];
};

export type GameResult = {
  templateId: string;
  score: number; // 0–10
  correct: number;
  total: number;
};

type RoundItem = { prompt: string; answer: string; choices?: string[] };

function scoreOf(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 10);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Shared UI chrome for all LexIsle mini-games. */
abstract class LexGameScene extends Phaser.Scene {
  protected wordSet!: GameWordSet;
  protected onDone!: (r: GameResult) => void;
  protected correct = 0;
  protected total = 0;
  protected round = 0;
  protected items: RoundItem[] = [];
  protected templateId = "lex-game";

  init(data: { wordSet: GameWordSet; onDone: (r: GameResult) => void }) {
    this.wordSet = data.wordSet;
    this.onDone = data.onDone;
    this.correct = 0;
    this.total = 0;
    this.round = 0;
  }

  create() {
    this.cameras.main.setBackgroundColor("#0b3d4a");
    this.add
      .text(20, 16, this.templateId, {
        fontFamily: "system-ui",
        fontSize: "18px",
        color: "#e8f7f4",
      })
      .setOrigin(0, 0);
    this.items = this.buildItems();
    this.showRound();
  }

  protected abstract buildItems(): RoundItem[];

  protected showRound() {
    if (this.round >= this.items.length) {
      this.finish();
      return;
    }
    const item = this.items[this.round];
    const y = 120;
    this.children.removeAll();
    this.add
      .text(20, 16, this.templateId, {
        fontFamily: "system-ui",
        fontSize: "18px",
        color: "#e8f7f4",
      })
      .setOrigin(0, 0);
    this.add
      .text(400, y, item.prompt, {
        fontFamily: "system-ui",
        fontSize: "28px",
        color: "#ffffff",
        align: "center",
        wordWrap: { width: 700 },
      })
      .setOrigin(0.5);

    const choices = item.choices ?? [item.answer];
    choices.forEach((c, i) => {
      const btn = this.add
        .text(400, 240 + i * 56, c, {
          fontFamily: "system-ui",
          fontSize: "24px",
          backgroundColor: "#1a6b7c",
          color: "#ffffff",
          padding: { x: 16, y: 10 },
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      btn.on("pointerdown", () => this.answer(c === item.answer));
    });
  }

  protected answer(ok: boolean) {
    this.total += 1;
    if (ok) this.correct += 1;
    this.round += 1;
    this.showRound();
  }

  protected finish() {
    this.onDone({
      templateId: this.templateId,
      score: scoreOf(this.correct, this.total),
      correct: this.correct,
      total: this.total,
    });
  }
}

/** Phoneme isolation / rhyming — pick the word that starts with the sound. */
export class EchoShellsScene extends LexGameScene {
  constructor() {
    super("echo-shells");
  }
  templateId = "echo-shells";
  protected buildItems(): RoundItem[] {
    const words = shuffle(this.wordSet.words).slice(0, 8);
    return words.map((w) => {
      const sound = w[0] ?? "?";
      const distractors = shuffle(this.wordSet.words.filter((x) => x !== w)).slice(0, 2);
      return {
        prompt: `Which word starts with /${sound}/?`,
        answer: w,
        choices: shuffle([w, ...distractors]),
      };
    });
  }
}

/** Phoneme blending — pick the blended word. */
export class BlendWheelScene extends LexGameScene {
  constructor() {
    super("blend-wheel");
  }
  templateId = "blend-wheel";
  protected buildItems(): RoundItem[] {
    const words = shuffle(this.wordSet.words).slice(0, 8);
    return words.map((w) => {
      const parts = w.split("").join(" · ");
      const distractors = shuffle(this.wordSet.words.filter((x) => x !== w)).slice(0, 2);
      return {
        prompt: `Blend: ${parts}`,
        answer: w,
        choices: shuffle([w, ...distractors]),
      };
    });
  }
}

/** Speeded whole-word recognition. */
export class FlashTideScene extends LexGameScene {
  constructor() {
    super("flash-tide");
  }
  templateId = "flash-tide";
  protected buildItems(): RoundItem[] {
    const words = shuffle(this.wordSet.words).slice(0, 10);
    return words.map((w) => {
      const distractors = shuffle(this.wordSet.words.filter((x) => x !== w)).slice(0, 2);
      return {
        prompt: `Find: ${w}`,
        answer: w,
        choices: shuffle([w, ...distractors]),
      };
    });
  }
}

/** Complete the word / choose missing letter. */
export class SoundFillScene extends LexGameScene {
  constructor() {
    super("sound-fill");
  }
  templateId = "sound-fill";
  protected buildItems(): RoundItem[] {
    const words = shuffle(this.wordSet.words.filter((w) => w.length >= 3)).slice(0, 8);
    return words.map((w) => {
      const idx = Math.floor(w.length / 2);
      const missing = w[idx];
      const blank = w.slice(0, idx) + "_" + w.slice(idx + 1);
      const alphabet = "abcdefghijklmnopqrstuvwxyz";
      const distractors = shuffle(alphabet.split("").filter((ch) => ch !== missing)).slice(0, 2);
      return {
        prompt: `Fill the blank: ${blank}`,
        answer: missing,
        choices: shuffle([missing, ...distractors]),
      };
    });
  }
}

/** Spell from a shown word (audio stub: show then hide). */
export class SpellSurgeScene extends LexGameScene {
  constructor() {
    super("spell-surge");
  }
  templateId = "spell-surge";

  protected buildItems(): RoundItem[] {
    return shuffle(this.wordSet.words)
      .slice(0, 6)
      .map((w) => ({
        // ponytail: MVP multiple choice; upgrade = keyboard + TTS
        prompt: `Pick the spelling: ${w}`,
        answer: w,
        choices: shuffle([
          w,
          ...shuffle(this.wordSet.words.filter((x) => x !== w)).slice(0, 2),
        ]),
      }));
  }
}

export const SCENE_BY_TEMPLATE: Record<
  string,
  typeof EchoShellsScene | typeof BlendWheelScene | typeof FlashTideScene | typeof SoundFillScene | typeof SpellSurgeScene
> = {
  "echo-shells": EchoShellsScene,
  "blend-wheel": BlendWheelScene,
  "flash-tide": FlashTideScene,
  "sound-fill": SoundFillScene,
  "spell-surge": SpellSurgeScene,
};

export const MVP_SCENES = [
  EchoShellsScene,
  BlendWheelScene,
  FlashTideScene,
  SoundFillScene,
  SpellSurgeScene,
] as const;
