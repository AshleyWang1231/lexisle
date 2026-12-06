/**
 * LexIsle Blend Wheel — juiced Phaser scene (original IP).
 * Copy to src/games/BlendWheelScene.ts and wire from PhaserGameHost for templateId blend-wheel.
 */
import Phaser from "phaser";

export type BlendWordSet = { words: string[] };
export type GameResult = {
  templateId: string;
  score: number;
  correct: number;
  total: number;
};

type Item = { word: string; parts: string[]; choices: string[] };

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function beep(ctx: AudioContext, freq: number, dur = 0.12, type: OscillatorType = "sine", gain = 0.08) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.value = gain;
  o.connect(g);
  g.connect(ctx.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.stop(ctx.currentTime + dur);
}

export class BlendWheelScene extends Phaser.Scene {
  private wordSet!: BlendWordSet;
  private onDone!: (r: GameResult) => void;
  private items: Item[] = [];
  private idx = 0;
  private correct = 0;
  private total = 0;
  private audio?: AudioContext;
  private wheel!: Phaser.GameObjects.Container;
  private crab!: Phaser.GameObjects.Container;
  private buoyGroup!: Phaser.GameObjects.Container;
  private prompt!: Phaser.GameObjects.Text;
  private busy = false;

  constructor() {
    super("blend-wheel");
  }

  init(data: { wordSet: BlendWordSet; onDone: (r: GameResult) => void }) {
    this.wordSet = data.wordSet;
    this.onDone = data.onDone;
    this.idx = 0;
    this.correct = 0;
    this.total = 0;
    this.busy = false;
  }

  create() {
    try {
      this.audio = new AudioContext();
    } catch {
      this.audio = undefined;
    }

    const w = this.scale.width;
    const h = this.scale.height;
    // Ocean backdrop
    this.add.rectangle(w / 2, h / 2, w, h, 0x0a4a5c);
    for (let i = 0; i < 6; i++) {
      const wave = this.add.ellipse(w * (0.1 + i * 0.18), h * 0.82 + (i % 2) * 12, 180, 36, 0x1a7a8c, 0.35);
      this.tweens.add({
        targets: wave,
        x: wave.x + 40,
        duration: 2800 + i * 200,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    this.prompt = this.add
      .text(w / 2, 36, "Blend Wheel", {
        fontFamily: "system-ui",
        fontSize: "22px",
        color: "#e8fff8",
      })
      .setOrigin(0.5);

    this.wheel = this.add.container(w / 2, h * 0.42);
    this.crab = this.buildCrab(w / 2 - 210, h * 0.42);
    this.buoyGroup = this.add.container(0, 0);

    this.items = shuffle(this.wordSet.words)
      .filter((x) => x.length >= 2)
      .slice(0, 8)
      .map((word) => {
        const parts = word.split("");
        const distractors = shuffle(this.wordSet.words.filter((x) => x !== word)).slice(0, 2);
        return { word, parts, choices: shuffle([word, ...distractors]) };
      });

    this.playRound();
  }

  private buildCrab(x: number, y: number) {
    const c = this.add.container(x, y);
    const body = this.add.ellipse(0, 0, 70, 48, 0xff6b4a);
    const eyeL = this.add.circle(-14, -18, 8, 0xffffff);
    const eyeR = this.add.circle(14, -18, 8, 0xffffff);
    const pupilL = this.add.circle(-14, -18, 3, 0x222222);
    const pupilR = this.add.circle(14, -18, 3, 0x222222);
    const clawL = this.add.ellipse(-42, 4, 28, 16, 0xff8a6a).setAngle(-25);
    const clawR = this.add.ellipse(42, 4, 28, 16, 0xff8a6a).setAngle(25);
    c.add([clawL, clawR, body, eyeL, eyeR, pupilL, pupilR]);
    this.tweens.add({
      targets: c,
      y: y - 8,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    return c;
  }

  private playRound() {
    if (this.idx >= this.items.length) {
      this.onDone({
        templateId: "blend-wheel",
        score: this.total ? Math.round((this.correct / this.total) * 10) : 0,
        correct: this.correct,
        total: this.total,
      });
      return;
    }
    this.busy = true;
    this.buoyGroup.removeAll(true);
    this.wheel.removeAll(true);

    const item = this.items[this.idx];
    this.prompt.setText(`Listen… then tap the word`);
    const n = item.parts.length;
    const colors = [0x3ecf8e, 0x4ecdc4, 0xf7b731, 0xa55eea, 0xfd79a8];

    item.parts.forEach((p, i) => {
      const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
      const r = 90;
      const seg = this.add.container(Math.cos(ang) * r * 0.15, Math.sin(ang) * r * 0.15);
      const disk = this.add.circle(Math.cos(ang) * r, Math.sin(ang) * r, 34, colors[i % colors.length]);
      const label = this.add
        .text(Math.cos(ang) * r, Math.sin(ang) * r, p, {
          fontFamily: "system-ui",
          fontSize: "26px",
          color: "#083344",
          fontStyle: "bold",
        })
        .setOrigin(0.5);
      seg.add([disk, label]);
      this.wheel.add(seg);
      disk.setScale(0);
      this.tweens.add({ targets: disk, scale: 1, duration: 280, delay: i * 180, ease: "Back.easeOut" });
    });

    this.tweens.add({
      targets: this.wheel,
      angle: 360,
      duration: 2400,
      ease: "Cubic.easeOut",
    });

    // Sequential phoneme beeps + pulses
    item.parts.forEach((p, i) => {
      this.time.delayedCall(200 + i * 320, () => {
        if (this.audio) beep(this.audio, 320 + i * 90, 0.14, "triangle", 0.1);
        const child = this.wheel.list[i] as Phaser.GameObjects.Container;
        if (child) this.tweens.add({ targets: child, scale: 1.25, duration: 120, yoyo: true });
        this.crab.setScale(1.08);
        this.tweens.add({ targets: this.crab, scale: 1, duration: 150 });
      });
    });

    this.time.delayedCall(200 + n * 320 + 400, () => {
      this.prompt.setText("Tap the blended word!");
      if (this.audio) beep(this.audio, 520, 0.2, "square", 0.06);
      this.spawnBuoys(item);
      this.busy = false;
    });
  }

  private spawnBuoys(item: Item) {
    const w = this.scale.width;
    const h = this.scale.height;
    const baseY = h * 0.78;
    item.choices.forEach((choice, i) => {
      const x = w * (0.22 + i * 0.28);
      const buoy = this.add
        .text(x, baseY, choice, {
          fontFamily: "system-ui",
          fontSize: "28px",
          backgroundColor: "#f4e2c0",
          color: "#1a3a44",
          padding: { x: 22, y: 14 },
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      buoy.setAlpha(0);
      this.buoyGroup.add(buoy);
      this.tweens.add({
        targets: buoy,
        alpha: 1,
        y: baseY - 10,
        duration: 350,
        delay: i * 80,
        ease: "Back.easeOut",
      });
      this.tweens.add({
        targets: buoy,
        y: baseY + 8,
        duration: 1100 + i * 100,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
      buoy.on("pointerdown", () => {
        if (this.busy) return;
        this.resolve(choice === item.word, buoy);
      });
    });
  }

  private resolve(ok: boolean, buoy: Phaser.GameObjects.Text) {
    this.busy = true;
    this.total += 1;
    if (ok) {
      this.correct += 1;
      if (this.audio) {
        beep(this.audio, 660, 0.1, "sine", 0.1);
        this.time.delayedCall(90, () => this.audio && beep(this.audio, 880, 0.16, "sine", 0.1));
      }
      this.tweens.add({ targets: buoy, scale: 1.3, duration: 160, yoyo: true });
      this.spawnConfetti();
      this.tweens.add({ targets: this.crab, y: this.crab.y - 30, duration: 200, yoyo: true });
      this.prompt.setText("Nice blend!");
    } else {
      if (this.audio) beep(this.audio, 140, 0.18, "sawtooth", 0.07);
      this.tweens.add({ targets: buoy, x: buoy.x + 10, duration: 50, yoyo: true, repeat: 4 });
      buoy.setStyle({ backgroundColor: "#f8a5a5" });
      this.prompt.setText("Try the next one…");
      this.tweens.add({ targets: this.crab, angle: -12, duration: 100, yoyo: true, repeat: 2 });
    }
    this.time.delayedCall(700, () => {
      this.idx += 1;
      this.playRound();
    });
  }

  private spawnConfetti() {
    const w = this.scale.width;
    for (let i = 0; i < 18; i++) {
      const p = this.add.circle(w / 2, this.scale.height * 0.42, 5, Phaser.Display.Color.HSVToRGB(Math.random(), 0.7, 1).color);
      this.tweens.add({
        targets: p,
        x: w / 2 + (Math.random() - 0.5) * 360,
        y: this.scale.height * 0.42 + 80 + Math.random() * 160,
        alpha: 0,
        duration: 700 + Math.random() * 400,
        onComplete: () => p.destroy(),
      });
    }
  }
}
