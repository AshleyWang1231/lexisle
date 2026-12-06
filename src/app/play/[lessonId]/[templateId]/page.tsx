"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Shell } from "@/components/ui/Shell";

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
  const router = useRouter();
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
    fetch(`/api/course/unlock?lessonId=${params.lessonId}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.unlocked) {
          setBlocked(true);
          router.replace("/map");
        }
      });
    fetch("/api/content")
      .then((r) => r.json())
      .then((pack) => {
        const found = pack.lessons.find((l: Lesson) => l.id === params.lessonId);
        setLesson(found ?? null);
      });
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user));
  }, [params.lessonId, router]);

  const onComplete = useCallback(
    async (payload: {
      score: number;
      templateId: string;
      durationSec: number;
      itemResults: { word: string; correct: boolean }[];
    }) => {
      setSaving(true);
      const res = await fetch("/api/game/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: params.lessonId,
          templateId: params.templateId,
          score: payload.score,
          maxScore: 10,
          durationSec: payload.durationSec,
          itemResults: payload.itemResults,
          source: "lesson",
        }),
      });
      const data = await res.json();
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

  if (blocked) {
    return (
      <Shell>
        <p>This stage is locked. Returning to Tidechoir Cay map…</p>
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

  return (
    <Shell name={user?.displayName} role={user?.role} pearls={user?.pearls}>
      <Link href={`/lesson/${lesson.id}`} className="text-sm text-teal-800 underline">
        ← Stage: {lesson.title}
      </Link>
      <h1 className="mt-2 font-display text-3xl text-teal-950">{title}</h1>
      <p className="text-sm text-teal-900/70">Island 6 · {lesson.title}</p>

      {result ? (
        <div className="card-panel mt-6 space-y-3">
          <p className="text-xl">
            Score {result.score}/10 {result.score >= 8 ? "— passed!" : "— need 8+ to clear this game"}
          </p>
          {result.lessonPassed && (
            <p className="text-teal-800">Stage cleared — next Tidechoir Cay stage unlocked on the map.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {result.nextGame && !result.lessonPassed && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => router.push(`/play/${lesson.id}/${result.nextGame}`)}
              >
                Next game: {TITLES[result.nextGame] ?? result.nextGame}
              </button>
            )}
            {result.lessonPassed && (
              <button type="button" className="btn-primary" onClick={() => router.push("/map")}>
                Back to Tidechoir Cay map
              </button>
            )}
            <button
              type="button"
              className="btn-secondary"
              onClick={() => router.push(`/lesson/${lesson.id}`)}
            >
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
