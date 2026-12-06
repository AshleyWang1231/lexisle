"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Shell } from "@/components/ui/Shell";
import { fetchMap } from "@/lib/client-api";
import { TEMPLATE_TITLES, getContentPack } from "@/lib/content";
import { buildIsland1Stages } from "@/lib/course";

type UserLite = { displayName?: string | null; role?: string; pearls?: number };

export default function MapPage() {
  const router = useRouter();
  const pack = useMemo(() => getContentPack(), []);
  const [user, setUser] = useState<UserLite | null>(null);
  const [progressByLesson, setProgressByLesson] = useState<
    Record<
      string,
      {
        passedAt: string | Date | null;
        readingDone: boolean;
        spellingDone: boolean;
        activitiesJson?: string;
      }
    >
  >({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fetchMap().then((data) => {
      if (data.error || !data.user) {
        router.replace("/");
        return;
      }
      if (data.user.role !== "student") {
        router.replace("/desk");
        return;
      }
      setUser(data.user);
      setProgressByLesson(data.progressByLesson ?? {});
      setReady(true);
    });
  }, [router]);

  const stages = useMemo(() => buildIsland1Stages(progressByLesson), [progressByLesson]);
  const cleared = stages.filter((s) => s.state === "cleared").length;
  const current = stages.find((s) => s.state === "current");

  if (!ready) {
    return (
      <Shell>
        <p>Loading Coral Cove map…</p>
      </Shell>
    );
  }

  return (
    <Shell name={user?.displayName} role={user?.role} pearls={user?.pearls}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-widest text-teal-800/70">Island 1</p>
          <h1 className="font-display text-4xl text-teal-950">{pack.island.title}</h1>
          <p className="mt-1 text-teal-900/80">
            Phonics course · {pack.island.band} · {cleared}/{stages.length} stages cleared
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/harbor-check" className="btn-secondary">
            Harbor Check
          </Link>
          {current && (
            <Link href={`/lesson/${current.lesson.id}`} className="btn-primary">
              Continue: {current.lesson.title}
            </Link>
          )}
        </div>
      </div>

      <section className="card-panel mb-8">
        <h2 className="font-display text-xl text-teal-950">Course path</h2>
        <p className="mt-1 text-sm text-teal-900/70">
          Clear each stage (all required games ≥ 8/10) to unlock the next. Original LexIsle sequence —
          letter sounds → CVC → tricky words → review.
        </p>
        <ol className="mt-4 flex flex-wrap gap-2 text-sm">
          {stages.map((s) => (
            <li
              key={s.lesson.id}
              className={`rounded-full px-3 py-1 ${
                s.state === "cleared"
                  ? "bg-teal-800 text-sand-50"
                  : s.state === "current"
                    ? "bg-coral-600 text-sand-50"
                    : "bg-sand-100 text-teal-900/50"
              }`}
            >
              {s.lesson.order}. {s.lesson.skillTags[0] ?? "lesson"}
            </li>
          ))}
        </ol>
      </section>

      <div className="relative space-y-3">
        {stages.map((s, i) => {
          const gamesLabel = s.lesson.games
            .map((g) => TEMPLATE_TITLES[g.templateId] ?? g.templateId)
            .join(" · ");
          const locked = s.state === "locked";
          const body = (
            <div
              className={`card-panel flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between ${
                s.state === "current"
                  ? "ring-2 ring-coral-600/50"
                  : s.state === "cleared"
                    ? "border-teal-700/30"
                    : "opacity-60"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg text-teal-950">
                    Stage {s.lesson.order}: {s.lesson.title}
                  </span>
                  {s.state === "cleared" && (
                    <span className="text-xs font-semibold uppercase text-teal-700">Cleared</span>
                  )}
                  {s.state === "current" && (
                    <span className="text-xs font-semibold uppercase text-coral-700">Current</span>
                  )}
                  {s.state === "locked" && (
                    <span className="text-xs font-semibold uppercase text-teal-900/40">Locked</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-teal-900/75">
                  Skills: {s.lesson.skillTags.join(", ")}
                  {s.lesson.wordSet.graphemes?.length
                    ? ` · graphemes ${s.lesson.wordSet.graphemes.join(" ")}`
                    : ""}
                </p>
                <p className="mt-1 text-xs text-teal-900/60">
                  Play: {gamesLabel} · games {s.gamesPassed}/{s.gamesRequired}
                  {" · "}
                  Reading {s.readingDone ? "✓" : "○"} · Spelling {s.spellingDone ? "✓" : "○"}
                </p>
              </div>
              {!locked && (
                <span className="btn-primary shrink-0 text-center">
                  {s.state === "cleared" ? "Replay" : "Enter stage"}
                </span>
              )}
            </div>
          );

          return (
            <div key={s.lesson.id} className="relative">
              {i < stages.length - 1 && (
                <div
                  aria-hidden
                  className="absolute left-6 top-full z-0 h-3 w-0.5 bg-teal-800/20 sm:left-8"
                />
              )}
              {locked ? (
                <div aria-disabled className="cursor-not-allowed">
                  {body}
                </div>
              ) : (
                <Link href={`/lesson/${s.lesson.id}`}>{body}</Link>
              )}
            </div>
          );
        })}
      </div>
    </Shell>
  );
}
