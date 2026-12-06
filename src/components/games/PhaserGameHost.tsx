"use client";

import { useEffect, useRef } from "react";
import type { GameResult, GameWordSet } from "@/games/phaser-game-stubs";

type Props = {
  templateId: string;
  wordSet: GameWordSet;
  onComplete: (
    result: GameResult & {
      durationSec: number;
      itemResults: { word: string; correct: boolean }[];
    },
  ) => void;
};

export default function PhaserGameHost({ templateId, wordSet, onComplete }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const startedAt = useRef(Date.now());
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    let game: import("phaser").Game | null = null;
    let cancelled = false;
    doneRef.current = false;
    startedAt.current = Date.now();

    (async () => {
      const Phaser = (await import("phaser")).default;
      const { SCENE_BY_TEMPLATE } = await import("@/games/phaser-game-stubs");
      // Showcase path: always use store-wired juiced BlendWheelScene for blend-wheel
      const { BlendWheelScene } = await import("@/games/BlendWheelScene");
      if (cancelled || !hostRef.current) return;
      hostRef.current.innerHTML = "";

      const SceneClass =
        templateId === "blend-wheel"
          ? BlendWheelScene
          : (SCENE_BY_TEMPLATE[templateId] ?? SCENE_BY_TEMPLATE["flash-tide"]);
      const key = templateId;

      game = new Phaser.Game({
        type: Phaser.AUTO,
        width: 800,
        height: 520,
        parent: hostRef.current,
        backgroundColor: "#0a4a5c",
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
        audio: { disableWebAudio: false },
      });

      game.scene.add(
        key,
        SceneClass,
        true,
        {
          wordSet,
          onDone: (r: GameResult) => {
            if (doneRef.current) return;
            doneRef.current = true;
            onCompleteRef.current({
              ...r,
              durationSec: Math.round((Date.now() - startedAt.current) / 1000),
              itemResults: Array.from({ length: r.total }, (_, i) => ({
                word: wordSet.words[i % wordSet.words.length] ?? "word",
                correct: i < r.correct,
              })),
            });
          },
        },
      );
    })();

    return () => {
      cancelled = true;
      game?.destroy(true);
    };
  }, [templateId, wordSet]);

  return (
    <div
      ref={hostRef}
      className="mx-auto aspect-[800/520] w-full max-w-[800px] overflow-hidden rounded-2xl border border-teal-900/20 bg-teal-950 shadow-lg"
    />
  );
}
