"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Shell } from "@/components/ui/Shell";
import { completeGame, fetchContent, fetchMe, fetchUnlock, go } from "@/lib/client-api";
import { getPackForLesson } from "@/lib/content";

const PhaserGameHost = dynamic(() => import("@/components/games/PhaserGameHost"), {
  ssr: false,
  loading: () => <p className="card-panel">Loading Phaser…</p>,
});

const TITLES: Record<string, string> = {
  "echo-shells": "Echo Shells",
  "blend-wheel": "Blend Wheel",
  "flash-tide": "Flash Tide",
  "sound-fill": "Sound Fill",
  "spell-surge": "Spell Surge",
};

type Lesson = {
  id: string;
  title: string;
  order?: number;
  wordSet: { words: string[]; graphemes?: string[]; phonemes?: string[] };
};

export default function PlayPage() {
  const params = useParams<{ lessonId: string; templateId: string }>();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [user, setUser] = useState<{ displayName?: string; role?: string; pearls?: number } | null>(
    null,
  );
  const [result, setResult] = useState<{
    score: number;
    pearls?: number;
    lessonPassed?: boolean;
    nextGame?: string | null;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const packMeta = getPackForLesson(params.lessonId);
    fetchUnlock(params.lessonId).then((d) => {
      if (!d.unlocked) {
        setBlocked(true);
        go(`/map/${packMeta?.island.id ?? "island-1"}`);
      }
    });
    fetchContent(packMeta?.island.id ?? "island-1").then((pack) => {
      const found = pack.lessons.find((l: Lesson) => l.id === params.lessonId);
      setLesson(found ?? null);
    });
    fetchMe().then((d) => setUser(d.user));
  }, [params.lessonId]);

  const onComplete = useCallback(
    async (payload: {
      score: number;
      templateId: string;
      durationSec: number;
      itemResults: { word: string; correct: boolean }[];
    }) => {
      setSaving(true);
      const data = await completeGame({
        lessonId: params.lessonId,
        templateId: params.templateId,
        score: payload.score,
        maxScore: 10,
        durationSec: payload.durationSec,
        itemResults: payload.itemResults,
        source: "lesson",
      });
      setResult({
        score: payload.score,
        pearls: data.pearls,
        lessonPassed: data.lessonPassed,
        nextGame: data.nextGame,
      });
      setSaving(false);
      if (data.pearls != null) setUser((u) => (u ? { ...u, pearls: data.pearls } : u));
    },
    [params.lessonId, params.templateId],
  );

  const packMeta = getPackForLesson(params.lessonId);

  if (blocked) {
    return (
      <Shell>
        <p>This stage is locked. Returning to island map…</p>
      </Shell>
    );
  }

  if (!lesson) {
    return (
      <Shell name={user?.displayName} role={user?.role} pearls={user?.pearls}>
        <p>Loading stage…</p>
      </Shell>
    );
  }

  const title = TITLES[params.templateId] ?? params.templateId;
  const islandTitle = packMeta?.island.title ?? "Island";
  const islandId = packMeta?.island.id ?? "island-1";

  return (
    <Shell name={user?.displayName} role={user?.role} pearls={user?.pearls}>
      <Link href={`/lesson/${lesson.id}`} className="text-sm text-teal-800 underline">
        ← Stage: {lesson.title}
      </Link>
      <h1 className="mt-2 font-display text-3xl text-teal-950">{title}</h1>
      <p className="text-sm text-teal-900/70">
        {islandTitle} · {lesson.title}
      </p>

      {result ? (
        <div className="card-panel mt-6 space-y-3">
          <p className="text-xl">
            Score {result.score}/10 {result.score >= 8 ? "— passed!" : "— need 8+ to clear this game"}
          </p>
          {result.lessonPassed && (
            <p className="text-teal-800">Stage cleared — next Coral Cove stage unlocked on the map.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {result.nextGame && !result.lessonPassed && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => go(`/play/${lesson.id}/${result.nextGame}`)}
              >
                Next game: {TITLES[result.nextGame] ?? result.nextGame}
              </button>
            )}
            {result.lessonPassed && (
              <button type="button" className="btn-primary" onClick={() => go(`/map/${islandId}`)}>
                Back to {islandTitle} map
              </button>
            )}
            <button type="button" className="btn-secondary" onClick={() => go(`/lesson/${lesson.id}`)}>
              Stage hub
            </button>
            <button type="button" className="btn-secondary" onClick={() => setResult(null)}>
              Play again
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6">
          {saving && <p className="mb-2 text-sm">Saving…</p>}
          <PhaserGameHost
            templateId={params.templateId}
            wordSet={lesson.wordSet}
            onComplete={onComplete}
          />
        </div>
      )}
    </Shell>
  );
}
