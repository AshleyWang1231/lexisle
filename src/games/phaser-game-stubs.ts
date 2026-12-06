/**
 * LexIsle Phaser 3 games — original IP, procedural art + WebAudio.
 * Blend Wheel is the kid-feel showcase; others are light interaction lifts.
 */
import Phaser from "phaser";
import { BlendWheelScene } from "./BlendWheelScene";
import {
  sfxCorrect,
  sfxPhoneme,
  sfxPop,
  sfxSplash,
  sfxTap,
  sfxWrong,
} from "./sfx";

export { BlendWheelScene };

export type GameWordSet = {
  words: string[];
  graphemes?: string[];
  phonemes?: string[];
};

export type GameResult = {
  templateId: string;
  score: number;
  correct: number;
  total: number;
};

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

function speak(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

/** Soft wave backdrop — shapes only. */
function drawWaves(scene: Phaser.Scene) {
  const g = scene.add.graphics();
  g.fillGradientStyle(0x062a33, 0x062a33, 0x1a7a8c, 0x0f5c6e, 1);
  g.fillRect(0, 0, 800, 520);
  for (let layer = 0; layer < 3; layer++) {
    const y0 = 360 + layer * 28;
    const color = [0x2a9d8f, 0x1a7a8c, 0x0b3d4a][layer]!;
    const wave = scene.add.graphics();
    wave.fillStyle(color, 0.35 - layer * 0.08);
    wave.beginPath();
    wave.moveTo(0, 520);
    for (let x = 0; x <= 800; x += 20) {
      wave.lineTo(x, y0 + Math.sin(x * 0.02 + layer) * (10 + layer * 4));
    }
    wave.lineTo(800, 520);
    wave.closePath();
    wave.fillPath();
    scene.tweens.add({
      targets: wave,
      x: layer % 2 === 0 ? 24 : -24,
      duration: 2800 + layer * 600,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }
  return g;
}

function pearlBurst(scene: Phaser.Scene, x: number, y: number) {
  for (let i = 0; i < 14; i++) {
    const p = scene.add.circle(x, y, 4 + Math.random() * 4, 0xf2cc8f);
    const angle = (Math.PI * 2 * i) / 14;
    scene.tweens.add({
      targets: p,
      x: x + Math.cos(angle) * (60 + Math.random() * 80),
      y: y + Math.sin(angle) * (40 + Math.random() * 70) - 30,
      alpha: 0,
      scale: 0.2,
      duration: 500 + Math.random() * 300,
      onComplete: () => p.destroy(),
    });
  }
}

function hud(scene: Phaser.Scene, title: string, score: number, total: number) {
  scene.add
    .text(16, 12, title, { fontFamily: "Georgia, serif", fontSize: "20px", color: "#f7f3ea" })
    .setDepth(20);
  return scene.add
    .text(784, 12, `${score}/${total}`, {
      fontFamily: "system-ui",
      fontSize: "18px",
      color: "#f2cc8f",
    })
    .setOrigin(1, 0)
    .setDepth(20);
}

// ─── Echo Shells ──────────────────────────────────────────────────────────

export class EchoShellsScene extends Phaser.Scene {
  private wordSet!: GameWordSet;
  private onDone!: (r: GameResult) => void;
  private correct = 0;
  private total = 0;
  private round = 0;
  private words: string[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private layer!: Phaser.GameObjects.Container;
  private locked = false;

  constructor() {
    super("echo-shells");
  }

  init(data: { wordSet: GameWordSet; onDone: (r: GameResult) => void }) {
    this.wordSet = data.wordSet;
    this.onDone = data.onDone;
    this.correct = 0;
    this.total = 0;
    this.round = 0;
  }

  create() {
    drawWaves(this);
    this.scoreText = hud(this, "Echo Shells", 0, 8);
    this.layer = this.add.container(0, 0);
    this.words = shuffle(this.wordSet.words).slice(0, 8);
    this.next();
  }

  private next() {
    if (this.round >= this.words.length) {
      this.onDone({
        templateId: "echo-shells",
        score: scoreOf(this.correct, this.total),
        correct: this.correct,
        total: this.total,
      });
      return;
    }
    this.locked = false;
    this.layer.removeAll(true);
    const word = this.words[this.round]!;
    const sound = word[0]!;
    speak(sound);
    sfxPhoneme(0);

    const pool = this.add.ellipse(400, 160, 220, 80, 0x1a7a8c).setStrokeStyle(4, 0xf2cc8f);
    const poolLabel = this.add
      .text(400, 160, `Drop a /${sound}/ shell`, {
        fontFamily: "system-ui",
        fontSize: "18px",
        color: "#f7f3ea",
      })
      .setOrigin(0.5);
    this.layer.add([pool, poolLabel]);

    const choices = shuffle([
      word,
      ...shuffle(this.wordSet.words.filter((w) => w !== word && w[0] !== sound)).slice(0, 2),
    ]).slice(0, 3);

    choices.forEach((w, i) => {
      const x = 180 + i * 220;
      const y = 360;
      const shell = this.add.container(x, y);
      const body = this.add.ellipse(0, 0, 100, 70, 0xe07a5f).setStrokeStyle(3, 0xf7f3ea);
      const txt = this.add
        .text(0, 0, w, { fontFamily: "Georgia, serif", fontSize: "22px", color: "#062a33" })
        .setOrigin(0.5);
      shell.add([body, txt]);
      shell.setSize(100, 70);
      shell.setInteractive(new Phaser.Geom.Ellipse(0, 0, 100, 70), Phaser.Geom.Ellipse.Contains);
      this.input.setDraggable(shell);
      this.layer.add(shell);
      this.tweens.add({ targets: shell, y: y - 8, duration: 800 + i * 100, yoyo: true, repeat: -1 });

      shell.on("drag", (_p: unknown, dragX: number, dragY: number) => {
        shell.x = dragX;
        shell.y = dragY;
      });
      shell.on("dragend", () => {
        if (this.locked) return;
        const hit = Phaser.Math.Distance.Between(shell.x, shell.y, 400, 160) < 90;
        if (!hit) {
          this.tweens.add({ targets: shell, x, y, duration: 200 });
          return;
        }
        this.locked = true;
        const ok = w[0]?.toLowerCase() === sound.toLowerCase();
        if (ok) {
          sfxCorrect();
          pearlBurst(this, 400, 160);
          this.correct += 1;
        } else {
          sfxWrong();
          this.cameras.main.shake(120, 0.01);
        }
        this.total += 1;
        this.scoreText.setText(`${this.correct}/${this.words.length}`);
        this.time.delayedCall(500, () => {
          this.round += 1;
          this.next();
        });
      });
    });
  }
}

// ─── Flash Tide ───────────────────────────────────────────────────────────

export class FlashTideScene extends Phaser.Scene {
  private wordSet!: GameWordSet;
  private onDone!: (r: GameResult) => void;
  private correct = 0;
  private total = 0;
  private round = 0;
  private words: string[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private target = "";
  private locked = false;

  constructor() {
    super("flash-tide");
  }

  init(data: { wordSet: GameWordSet; onDone: (r: GameResult) => void }) {
    this.wordSet = data.wordSet;
    this.onDone = data.onDone;
    this.correct = 0;
    this.total = 0;
    this.round = 0;
  }

  create() {
    drawWaves(this);
    this.scoreText = hud(this, "Flash Tide", 0, 10);
    this.words = shuffle(this.wordSet.words).slice(0, 10);
    this.next();
  }

  private next() {
    if (this.round >= this.words.length) {
      this.onDone({
        templateId: "flash-tide",
        score: scoreOf(this.correct, this.total),
        correct: this.correct,
        total: this.total,
      });
      return;
    }
    this.locked = false;
    this.children.list.filter((c) => c.name === "floater").forEach((c) => c.destroy());

    this.target = this.words[this.round]!;
    const banner = this.add
      .text(400, 70, `Tap: ${this.target}`, {
        fontFamily: "Georgia, serif",
        fontSize: "32px",
        color: "#f2cc8f",
      })
      .setOrigin(0.5)
      .setName("floater");
    speak(this.target);
    sfxPop();
    this.time.delayedCall(700, () => {
      this.tweens.add({
        targets: banner,
        alpha: 0,
        duration: 250,
        onComplete: () => banner.destroy(),
      });
      this.spawnTide();
    });
  }

  private spawnTide() {
    const pool = shuffle([
      this.target,
      ...shuffle(this.wordSet.words.filter((w) => w !== this.target)).slice(0, 4),
    ]);
    let hit = false;
    pool.forEach((w, i) => {
      const y = 140 + i * 60;
      const t = this.add
        .text(-80, y, w, {
          fontFamily: "Georgia, serif",
          fontSize: "28px",
          backgroundColor: "#1a7a8c",
          color: "#f7f3ea",
          padding: { x: 14, y: 8 },
        })
        .setInteractive({ useHandCursor: true })
        .setName("floater");
      this.tweens.add({
        targets: t,
        x: 900,
        duration: 3200 + i * 200,
        ease: "Linear",
        onComplete: () => {
          t.destroy();
          if (!hit && w === this.target && !this.locked) {
            // sunk — miss
            this.locked = true;
            sfxWrong();
            this.total += 1;
            this.round += 1;
            this.time.delayedCall(300, () => this.next());
          }
        },
      });
      t.on("pointerdown", () => {
        if (this.locked || hit) return;
        hit = true;
        this.locked = true;
        const ok = w === this.target;
        if (ok) {
          sfxCorrect();
          pearlBurst(this, t.x, t.y);
          this.correct += 1;
        } else {
          sfxWrong();
          this.cameras.main.shake(100, 0.01);
        }
        this.total += 1;
        this.scoreText.setText(`${this.correct}/${this.words.length}`);
        this.tweens.killTweensOf(t);
        this.time.delayedCall(450, () => {
          this.round += 1;
          this.next();
        });
      });
    });
  }
}

// ─── Sound Fill ───────────────────────────────────────────────────────────

export class SoundFillScene extends Phaser.Scene {
  private wordSet!: GameWordSet;
  private onDone!: (r: GameResult) => void;
  private correct = 0;
  private total = 0;
  private round = 0;
  private items: { word: string; idx: number; missing: string; blank: string }[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private layer!: Phaser.GameObjects.Container;
  private locked = false;

  constructor() {
    super("sound-fill");
  }

  init(data: { wordSet: GameWordSet; onDone: (r: GameResult) => void }) {
    this.wordSet = data.wordSet;
    this.onDone = data.onDone;
    this.correct = 0;
    this.total = 0;
    this.round = 0;
  }

  create() {
    drawWaves(this);
    this.scoreText = hud(this, "Sound Fill", 0, 8);
    this.layer = this.add.container(0, 0);
    this.items = shuffle(this.wordSet.words.filter((w) => w.length >= 3))
      .slice(0, 8)
      .map((w) => {
        const idx = Math.floor(w.length / 2);
        return {
          word: w,
          idx,
          missing: w[idx]!,
          blank: w.slice(0, idx) + "_" + w.slice(idx + 1),
        };
      });
    this.next();
  }

  private next() {
    if (this.round >= this.items.length) {
      this.onDone({
        templateId: "sound-fill",
        score: scoreOf(this.correct, this.total),
        correct: this.correct,
        total: this.total,
      });
      return;
    }
    this.locked = false;
    this.layer.removeAll(true);
    const item = this.items[this.round]!;
    speak(item.word);

    const slot = this.add
      .text(400, 160, item.blank.split("").join(" "), {
        fontFamily: "Georgia, serif",
        fontSize: "48px",
        color: "#f7f3ea",
      })
      .setOrigin(0.5);
    this.layer.add(slot);

    const drop = this.add.rectangle(400, 250, 72, 72, 0x0f5c6e).setStrokeStyle(3, 0xf2cc8f);
    this.layer.add(drop);

    const alphabet = "abcdefghijklmnopqrstuvwxyz";
    const tiles = shuffle([
      item.missing,
      ...shuffle(alphabet.split("").filter((c) => c !== item.missing)).slice(0, 4),
    ]);

    tiles.forEach((ch, i) => {
      const x = 140 + i * 130;
      const y = 400;
      const tile = this.add.container(x, y);
      const bg = this.add.rectangle(0, 0, 64, 64, 0xf2cc8f).setStrokeStyle(3, 0xe07a5f);
      const label = this.add
        .text(0, 0, ch, { fontFamily: "Georgia, serif", fontSize: "32px", color: "#062a33" })
        .setOrigin(0.5);
      tile.add([bg, label]);
      tile.setSize(64, 64);
      tile.setInteractive(new Phaser.Geom.Rectangle(-32, -32, 64, 64), Phaser.Geom.Rectangle.Contains);
      this.input.setDraggable(tile);
      this.layer.add(tile);
      // drop-in bounce
      tile.y = -40;
      this.tweens.add({ targets: tile, y, duration: 400 + i * 80, ease: "Bounce.easeOut" });
      sfxPop();

      tile.on("drag", (_p: unknown, dragX: number, dragY: number) => {
        tile.x = dragX;
        tile.y = dragY;
      });
      tile.on("dragend", () => {
        if (this.locked) return;
        const hit = Phaser.Math.Distance.Between(tile.x, tile.y, 400, 250) < 55;
        if (!hit) {
          this.tweens.add({ targets: tile, x, y, duration: 200 });
          return;
        }
        this.locked = true;
        this.tweens.add({ targets: tile, x: 400, y: 250, duration: 120 });
        const ok = ch === item.missing;
        if (ok) {
          sfxCorrect();
          sfxSplash();
          pearlBurst(this, 400, 250);
          slot.setText(item.word.split("").join(" "));
          this.correct += 1;
        } else {
          sfxWrong();
          this.cameras.main.shake(100, 0.01);
        }
        this.total += 1;
        this.scoreText.setText(`${this.correct}/${this.items.length}`);
        this.time.delayedCall(500, () => {
          this.round += 1;
          this.next();
        });
      });
    });
  }
}

// ─── Spell Surge ──────────────────────────────────────────────────────────

export class SpellSurgeScene extends Phaser.Scene {
  private wordSet!: GameWordSet;
  private onDone!: (r: GameResult) => void;
  private correct = 0;
  private total = 0;
  private round = 0;
  private words: string[] = [];
  private typed = "";
  private scoreText!: Phaser.GameObjects.Text;
  private typedText!: Phaser.GameObjects.Text;
  private target = "";
  private locked = false;
  private keyHandler?: (e: KeyboardEvent) => void;

  constructor() {
    super("spell-surge");
  }

  init(data: { wordSet: GameWordSet; onDone: (r: GameResult) => void }) {
    this.wordSet = data.wordSet;
    this.onDone = data.onDone;
    this.correct = 0;
    this.total = 0;
    this.round = 0;
  }

  create() {
    drawWaves(this);
    this.scoreText = hud(this, "Spell Surge", 0, 6);
    this.words = shuffle(this.wordSet.words).slice(0, 6);
    this.typedText = this.add
      .text(400, 280, "", {
        fontFamily: "Georgia, serif",
        fontSize: "42px",
        color: "#f2cc8f",
      })
      .setOrigin(0.5);

    this.keyHandler = (e: KeyboardEvent) => this.onKey(e);
    window.addEventListener("keydown", this.keyHandler);
    this.events.once("shutdown", () => {
      if (this.keyHandler) window.removeEventListener("keydown", this.keyHandler);
    });
    this.next();
  }

  private next() {
    if (this.round >= this.words.length) {
      if (this.keyHandler) window.removeEventListener("keydown", this.keyHandler);
      this.onDone({
        templateId: "spell-surge",
        score: scoreOf(this.correct, this.total),
        correct: this.correct,
        total: this.total,
      });
      return;
    }
    this.locked = false;
    this.typed = "";
    this.typedText.setText("");
    this.target = this.words[this.round]!;
    this.children.list.filter((c) => c.name === "hint").forEach((c) => c.destroy());

    const hint = this.add
      .text(400, 140, this.target, {
        fontFamily: "Georgia, serif",
        fontSize: "40px",
        color: "#7ec8c0",
      })
      .setOrigin(0.5)
      .setName("hint");
    speak(this.target);
    this.time.delayedCall(900, () => {
      this.tweens.add({
        targets: hint,
        alpha: 0,
        duration: 300,
        onComplete: () => hint.destroy(),
      });
    });

    const letters = shuffle([
      ...new Set(this.target.toLowerCase().split("")),
      ...shuffle("abcdefghijklmnopqrstuvwxyz".split("")).slice(0, 4),
    ]).slice(0, 10);
    letters.forEach((ch, i) => {
      const x = 80 + (i % 10) * 72;
      const y = 400;
      const b = this.add
        .circle(x, y, 26, 0x1a7a8c)
        .setStrokeStyle(2, 0xf7f3ea)
        .setInteractive({ useHandCursor: true })
        .setName("hint");
      const t = this.add
        .text(x, y, ch, { fontFamily: "system-ui", fontSize: "20px", color: "#f7f3ea" })
        .setOrigin(0.5)
        .setName("hint");
      b.on("pointerdown", () => this.typeChar(ch));
      this.tweens.add({
        targets: [b, t],
        y: y - 6,
        duration: 700 + (i % 3) * 100,
        yoyo: true,
        repeat: -1,
      });
    });

    this.add
      .text(400, 330, "Type or tap letters · Enter to check", {
        fontFamily: "system-ui",
        fontSize: "14px",
        color: "#b8e0d2",
      })
      .setOrigin(0.5)
      .setName("hint");
  }

  private onKey(e: KeyboardEvent) {
    if (this.locked) return;
    if (e.key === "Enter") {
      this.check();
      return;
    }
    if (e.key === "Backspace") {
      this.typed = this.typed.slice(0, -1);
      this.typedText.setText(this.typed);
      sfxTap();
      return;
    }
    if (/^[a-zA-Z]$/.test(e.key)) this.typeChar(e.key.toLowerCase());
  }

  private typeChar(ch: string) {
    if (this.locked) return;
    this.typed += ch;
    this.typedText.setText(this.typed);
    sfxSplash();
    const splash = this.add.circle(400 + (Math.random() * 40 - 20), 280, 6, 0x7ec8c0);
    this.tweens.add({
      targets: splash,
      alpha: 0,
      y: 250,
      duration: 300,
      onComplete: () => splash.destroy(),
    });
    if (this.typed.length >= this.target.length) this.check();
  }

  private check() {
    if (this.locked) return;
    this.locked = true;
    const ok = this.typed.toLowerCase() === this.target.toLowerCase();
    if (ok) {
      sfxCorrect();
      pearlBurst(this, 400, 280);
      this.correct += 1;
    } else {
      sfxWrong();
      this.cameras.main.shake(120, 0.01);
      this.typedText.setColor("#e07a5f");
    }
    this.total += 1;
    this.scoreText.setText(`${this.correct}/${this.words.length}`);
    this.time.delayedCall(550, () => {
      this.typedText.setColor("#f2cc8f");
      this.round += 1;
      this.next();
    });
  }
}

export const SCENE_BY_TEMPLATE: Record<
  string,
  | typeof EchoShellsScene
  | typeof BlendWheelScene
  | typeof FlashTideScene
  | typeof SoundFillScene
  | typeof SpellSurgeScene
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
