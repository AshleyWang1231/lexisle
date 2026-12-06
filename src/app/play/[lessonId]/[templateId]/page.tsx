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

type Lesson = {
  id: string;
  title: string;
  wordSet: { words: string[]; graphemes?: string[]; phonemes?: string[] };
};

export default function PlayPage() {
  const params = useParams<{ lessonId: string; templateId: string }>();
  const router = useRouter();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [user, setUser] = useState<{ displayName?: string; role?: string; pearls?: number } | null>(
    null,
  );
  const [result, setResult] = useState<{ score: number; pearls?: number; lessonPassed?: boolean } | null>(
    null,
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/content?lesson=${encodeURIComponent(params.lessonId)}`)
      .then((r) => r.json())
      .then((pack) => {
        if (pack.error) {
          setLesson(null);
          return;
        }
        const found = pack.lessons.find((l: Lesson) => l.id === params.lessonId);
        setLesson(found ?? null);
      });
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user));
  }, [params.lessonId]);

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
      setResult({ score: payload.score, pearls: data.pearls, lessonPassed: data.lessonPassed });
      setSaving(false);
      if (data.pearls != null) setUser((u) => (u ? { ...u, pearls: data.pearls } : u));
    },
    [params.lessonId, params.templateId],
  );

  if (!lesson) {
    return (
      <Shell name={user?.displayName} role={user?.role} pearls={user?.pearls}>
        <p>Loading lesson…</p>
      </Shell>
    );
  }

  return (
    <Shell name={user?.displayName} role={user?.role} pearls={user?.pearls}>
      <Link href={`/lesson/${lesson.id}`} className="text-sm text-teal-800 underline">
        ← {lesson.title}
      </Link>
      <h1 className="mt-2 font-display text-3xl text-teal-950">{params.templateId}</h1>

      {result ? (
        <div className="card-panel mt-6 space-y-3">
          <p className="text-xl">
            Score {result.score}/10 {result.score >= 8 ? "— passed!" : "— try again for 8+"}
          </p>
          {result.lessonPassed && <p>Lesson complete — pearls earned.</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={() => router.push(`/lesson/${lesson.id}`)}>
              Back to lesson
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
