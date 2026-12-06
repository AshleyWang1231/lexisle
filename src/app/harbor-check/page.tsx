"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Shell } from "@/components/ui/Shell";

type PackLite = {
  island?: { id: string; title: string };
  harborCheck: {
    readingItems: { prompt: string; choices: string[]; answer: string; mapsToLesson: string }[];
    spellingItems: { promptAudioHint: string; answer: string; mapsToLesson: string }[];
    stopAfterErrors: number;
  };
};

function HarborCheckInner() {
  const searchParams = useSearchParams();
  const islandId = searchParams.get("island") ?? "island-1";
  const [pack, setPack] = useState<PackLite | null>(null);
  const [user, setUser] = useState<{ displayName?: string; role?: string; pearls?: number } | null>(null);
  const [track, setTrack] = useState<"reading" | "spelling">("reading");
  const [index, setIndex] = useState(0);
  const [errors, setErrors] = useState(0);
  const [results, setResults] = useState<
    { answer: string; correct: boolean; mapsToLesson: string }[]
  >([]);
  const [done, setDone] = useState<{ score: number; maxScore: number; bothComplete?: boolean } | null>(
    null,
  );
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPack(null);
    setTrack("reading");
    setIndex(0);
    setErrors(0);
    setResults([]);
    setDone(null);
    setInput("");
    fetch(`/api/content?island=${encodeURIComponent(islandId)}`)
      .then((r) => r.json())
      .then(setPack)
      .catch(() => setPack(null));
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user));
  }, [islandId]);

  const items = useMemo(() => {
    if (!pack) return [];
    return track === "reading" ? pack.harborCheck.readingItems : pack.harborCheck.spellingItems;
  }, [pack, track]);

  const current = items[index];

  async function finishTrack(
    nextResults: { answer: string; correct: boolean; mapsToLesson: string }[],
  ) {
    setBusy(true);
    const res = await fetch("/api/harbor/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ track, results: nextResults, islandId }),
    });
    const data = await res.json();
    setBusy(false);
    setDone({ score: data.score, maxScore: data.maxScore, bothComplete: data.bothComplete });
    if (track === "reading" && !data.bothComplete) {
      // offer spelling next via UI
    }
  }

  function choose(answer: string) {
    if (!current || busy) return;
    const correct =
      track === "reading"
        ? answer === (current as { answer: string }).answer
        : answer.trim().toLowerCase() === (current as { answer: string }).answer.toLowerCase();
    const mapsToLesson = (current as { mapsToLesson: string }).mapsToLesson;
    const nextResults = [
      ...results,
      { answer: (current as { answer: string }).answer, correct, mapsToLesson },
    ];
    const nextErrors = errors + (correct ? 0 : 1);
    setResults(nextResults);
    setErrors(nextErrors);
    setInput("");

    const stop = pack!.harborCheck.stopAfterErrors;
    if (nextErrors >= stop || index + 1 >= items.length) {
      finishTrack(nextResults);
      return;
    }
    setIndex((i) => i + 1);
  }

  function startSpelling() {
    setTrack("spelling");
    setIndex(0);
    setErrors(0);
    setResults([]);
    setDone(null);
    setInput("");
  }

  if (!pack) {
    return (
      <Shell name={user?.displayName} role={user?.role} pearls={user?.pearls}>
        <p>Loading Harbor Check…</p>
      </Shell>
    );
  }

  return (
    <Shell name={user?.displayName} role={user?.role} pearls={user?.pearls}>
      <h1 className="font-display text-4xl text-teal-950">Harbor Check</h1>
      <p className="mt-2 text-teal-900/80">
        {pack.island?.title ?? "Island"} placement for reading & spelling. Stops after{" "}
        {pack.harborCheck.stopAfterErrors} errors per track.
      </p>

      {done ? (
        <div className="card-panel mt-8 space-y-4">
          <p className="text-xl">
            {track} score: {done.score} / {done.maxScore}
          </p>
          {track === "reading" && !done.bothComplete ? (
            <button type="button" className="btn-primary" onClick={startSpelling}>
              Continue to spelling
            </button>
          ) : (
            <Link
              href={pack.island?.id ? `/map/${pack.island.id}` : "/map"}
              className="btn-primary inline-block"
            >
              See my targets on the map
            </Link>
          )}
        </div>
      ) : current ? (
        <div className="card-panel mt-8">
          <p className="mb-2 text-sm text-teal-900/60">
            {track} · item {index + 1} / {items.length} · errors {errors}
          </p>
          {track === "reading" ? (
            <>
              <p className="font-display text-2xl text-teal-950">
                {(current as { prompt: string }).prompt}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {(current as { choices: string[] }).choices.map((c) => (
                  <button key={c} type="button" className="btn-choice" onClick={() => choose(c)}>
                    {c}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <p className="font-display text-2xl text-teal-950">
                Spell: {(current as { promptAudioHint: string }).promptAudioHint}
              </p>
              <p className="mt-1 text-sm text-teal-900/60">(Audio stub — word shown for MVP)</p>
              <form
                className="mt-6 flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  choose(input);
                }}
              >
                <input
                  className="input flex-1"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  autoFocus
                />
                <button type="submit" className="btn-primary">
                  Check
                </button>
              </form>
            </>
          )}
        </div>
      ) : null}
    </Shell>
  );
}

export default function HarborCheckPage() {
  return (
    <Suspense
      fallback={
        <Shell>
          <p>Loading Harbor Check…</p>
        </Shell>
      }
    >
      <HarborCheckInner />
    </Suspense>
  );
}
