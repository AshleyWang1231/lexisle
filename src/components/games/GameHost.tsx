"use client";

import { useEffect, useRef, useState } from "react";

export type GameItemResult = { word: string; correct: boolean };

type Props = {
  templateId: string;
  words: string[];
  graphemes?: string[];
  onComplete: (payload: {
    score: number;
    maxScore: number;
    itemResults: GameItemResult[];
    durationSec: number;
  }) => void;
};

function pick<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  while (out.length < n && copy.length) {
    const i = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(i, 1)[0]);
  }
  return out;
}

function speak(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

/** ponytail: one React mini-game shell instead of five Phaser scenes; Phaser canvas wraps shared UI chrome. */
export default function GameHost({ templateId, words, graphemes = [], onComplete }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [results, setResults] = useState<GameItemResult[]>([]);
  const [deck, setDeck] = useState<string[]>([]);
  const [choices, setChoices] = useState<string[]>([]);
  const [prompt, setPrompt] = useState("");
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [startedAt] = useState(() => Date.now());
  const maxScore = 10;

  useEffect(() => {
    let game: import("phaser").Game | null = null;
    let cancelled = false;

    (async () => {
      const Phaser = (await import("phaser")).default;
      if (cancelled || !hostRef.current) return;
      hostRef.current.innerHTML = "";
      class Boot extends Phaser.Scene {
        create() {
          const g = this.add.graphics();
          g.fillGradientStyle(0x0b3d4a, 0x0b3d4a, 0x1a7a8c, 0x2a9d8f, 1);
          g.fillRect(0, 0, 800, 200);
          this.add
            .text(400, 70, titleFor(templateId), {
              fontFamily: "Georgia, serif",
              fontSize: "36px",
              color: "#f4f1de",
            })
            .setOrigin(0.5);
          this.add
            .text(400, 120, "Tap answers below — placeholder art OK", {
              fontFamily: "system-ui",
              fontSize: "16px",
              color: "#b8e0d2",
            })
            .setOrigin(0.5);
          for (let i = 0; i < 8; i++) {
            const pearl = this.add.circle(80 + i * 90, 170, 8, 0xf2cc8f);
            this.tweens.add({
              targets: pearl,
              y: 160,
              duration: 800 + i * 80,
              yoyo: true,
              repeat: -1,
            });
          }
        }
      }
      game = new Phaser.Game({
        type: Phaser.AUTO,
        width: 800,
        height: 200,
        parent: hostRef.current,
        backgroundColor: "#0b3d4a",
        scene: [Boot],
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
      });
      setReady(true);
    })();

    return () => {
      cancelled = true;
      game?.destroy(true);
    };
  }, [templateId]);

  useEffect(() => {
    const base = words.length ? words : ["cat", "dog", "sun"];
    const d = pick(base, Math.min(maxScore, Math.max(base.length, maxScore)));
    while (d.length < maxScore) d.push(base[d.length % base.length]);
    setDeck(d);
    setRound(0);
    setScore(0);
    setResults([]);
    setFeedback(null);
    setInput("");
  }, [templateId, words]);

  useEffect(() => {
    if (!deck.length || round >= maxScore) return;
    const word = deck[round];
    setupPrompt(templateId, word, words, graphemes, setPrompt, setChoices);
    if (templateId === "spell-surge" || templateId === "echo-shells") {
      speak(word);
    }
  }, [deck, round, templateId, words, graphemes]);

  function finish(nextResults: GameItemResult[], nextScore: number) {
    onComplete({
      score: nextScore,
      maxScore,
      itemResults: nextResults,
      durationSec: Math.round((Date.now() - startedAt) / 1000),
    });
  }

  function answer(correct: boolean, word: string) {
    const nextResults = [...results, { word, correct }];
    const nextScore = score + (correct ? 1 : 0);
    setResults(nextResults);
    setScore(nextScore);
    setFeedback(correct ? "Nice!" : `It was “${word}”`);
    setInput("");
    setTimeout(() => {
      setFeedback(null);
      if (round + 1 >= maxScore) finish(nextResults, nextScore);
      else setRound((r) => r + 1);
    }, 550);
  }

  function submitChoice(choice: string) {
    const word = deck[round];
    if (templateId === "sound-fill") {
      answer(choice.toLowerCase() === missingLetter(word).toLowerCase(), word);
      return;
    }
    if (templateId === "echo-shells") {
      answer(choice.toLowerCase() === word[0].toLowerCase(), word);
      return;
    }
    answer(choice.toLowerCase() === word.toLowerCase(), word);
  }

  function submitTyped(e: React.FormEvent) {
    e.preventDefault();
    const word = deck[round];
    answer(input.trim().toLowerCase() === word.toLowerCase(), word);
  }

  if (!deck.length) return <p>Loading words…</p>;

  const word = deck[round];

  return (
    <div className="space-y-4">
      <div ref={hostRef} className="w-full overflow-hidden rounded-xl border border-teal-900/30" />
      {!ready && <p className="text-sm text-teal-900/70">Loading game canvas…</p>}
      <div className="rounded-2xl bg-white/80 p-5 shadow-sm backdrop-blur">
        <div className="mb-3 flex items-center justify-between text-sm text-teal-900/70">
          <span>
            Round {Math.min(round + 1, maxScore)} / {maxScore}
          </span>
          <span>
            Score {score} / {maxScore}
          </span>
        </div>
        <p className="mb-4 font-display text-2xl text-teal-950">{prompt}</p>

        {templateId === "spell-surge" ? (
          <form onSubmit={submitTyped} className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={() => speak(word)}>
              Hear again
            </button>
            <input
              className="input flex-1"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              autoFocus
              autoComplete="off"
              placeholder="Type the word"
            />
            <button type="submit" className="btn-primary">
              Check
            </button>
          </form>
        ) : (
          <div className="flex flex-wrap gap-3">
            {templateId === "echo-shells" && (
              <button type="button" className="btn-secondary" onClick={() => speak(word)}>
                Hear word
              </button>
            )}
            {choices.map((c) => (
              <button key={c} type="button" className="btn-choice" onClick={() => submitChoice(c)}>
                {c}
              </button>
            ))}
          </div>
        )}

        {feedback && (
          <p className="mt-4 text-lg font-semibold text-coral-700" aria-live="polite">
            {feedback}
          </p>
        )}
      </div>
    </div>
  );
}

function titleFor(id: string) {
  return (
    {
      "echo-shells": "Echo Shells",
      "blend-wheel": "Blend Wheel",
      "flash-tide": "Flash Tide",
      "sound-fill": "Sound Fill",
      "spell-surge": "Spell Surge",
    } as Record<string, string>
  )[id] ?? id;
}

function missingLetter(word: string) {
  if (word.length < 2) return word;
  const i = Math.min(1, word.length - 1);
  return word[i];
}

function setupPrompt(
  templateId: string,
  word: string,
  pool: string[],
  graphemes: string[],
  setPrompt: (s: string) => void,
  setChoices: (c: string[]) => void,
) {
  if (templateId === "echo-shells") {
    setPrompt(`What is the first sound in this word?`);
    const first = word[0];
    const distractors = (graphemes.length ? graphemes : "abcdefghijklmnopqrstuvwxyz".split("")).filter(
      (g) => g[0] !== first,
    );
    setChoices(pick([first, ...pick(distractors, 3)], 4));
    return;
  }
  if (templateId === "blend-wheel") {
    const parts = word.split("").join(" · ");
    setPrompt(`Blend: ${parts}`);
    const distractors = pool.filter((w) => w !== word);
    setChoices(pick([word, ...pick(distractors, 3)], 4));
    return;
  }
  if (templateId === "flash-tide") {
    setPrompt(`Find the word: ${word}`);
    const distractors = pool.filter((w) => w !== word);
    setChoices(pick([word, ...pick(distractors.length ? distractors : ["map", "tin", "hop"], 3)], 4));
    return;
  }
  if (templateId === "sound-fill") {
    const miss = missingLetter(word);
    const blanked = word.split("").map((ch, i) => (i === 1 ? "_" : ch)).join("");
    setPrompt(`Fill the missing letter: ${blanked}`);
    const letters = "abcdefghijklmnopqrstuvwxyz".split("").filter((l) => l !== miss);
    setChoices(pick([miss, ...pick(letters, 3)], 4));
    return;
  }
  // spell-surge
  setPrompt("Listen, then spell the word.");
  setChoices([]);
}
