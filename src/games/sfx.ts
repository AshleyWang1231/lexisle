/**
 * Original LexIsle SFX — Web Audio oscillators only (no external samples).
 * ponytail: procedural beeps; swap for recorded wavs when audio pack lands.
 */

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType = "sine",
  gain = 0.08,
  when = 0,
) {
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + when;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

export function sfxTap() {
  tone(520, 0.05, "triangle", 0.05);
}
export function sfxSpin() {
  tone(240, 0.07, "sawtooth", 0.035);
}
/** Different pitch per phoneme index */
export function sfxPhoneme(i: number) {
  const base = [392, 494, 587, 659, 740][i % 5]!;
  tone(base, 0.12, "sine", 0.09);
  tone(base * 1.5, 0.08, "triangle", 0.04, 0.04);
}
export function sfxCorrect() {
  tone(523, 0.09, "sine", 0.09);
  tone(659, 0.1, "sine", 0.08, 0.08);
  tone(784, 0.16, "triangle", 0.07, 0.16);
}
export function sfxWrong() {
  tone(180, 0.12, "square", 0.055);
  tone(140, 0.18, "sawtooth", 0.045, 0.08);
}
export function sfxWin() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, "triangle", 0.07, i * 0.09));
}
export function sfxPop() {
  tone(880, 0.05, "sine", 0.05);
}
export function sfxSplash() {
  tone(300, 0.04, "triangle", 0.04);
  tone(180, 0.08, "sine", 0.03, 0.03);
}
