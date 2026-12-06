"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Shell } from "@/components/ui/Shell";
import { fetchMap, go } from "@/lib/client-api";
import { getAllPacks } from "@/lib/content";

type UserLite = { displayName?: string | null; role?: string; pearls?: number };

const BLURBS: Record<string, string> = {
  "island-1": "Letter sounds → CVC → tricky words → review",
  "island-2": "Digraphs & blends — sh/ch/th through ending blends",
  "island-6": "Long vowels, patterns, soft c/g, suffixes, tricky words",
};

export default function WorldMapPage() {
  const packs = useMemo(() => getAllPacks(), []);
  const [user, setUser] = useState<UserLite | null>(null);
  const [progressByLesson, setProgressByLesson] = useState<
    Record<string, { passedAt: string | Date | null }>
  >({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fetchMap().then((data) => {
      if (data.error || !data.user) {
        go("/");
        return;
      }
      if (data.user.role !== "student") {
        go("/desk");
        return;
      }
      setUser(data.user);
      setProgressByLesson(data.progressByLesson ?? {});
      setReady(true);
    });
  }, []);

  if (!ready) {
    return (
      <Shell>
        <p>Loading LexIsle map…</p>
      </Shell>
    );
  }

  const passedLessonIds = new Set(
    Object.entries(progressByLesson)
      .filter(([, p]) => !!p.passedAt)
      .map(([id]) => id),
  );

  return (
    <Shell name={user?.displayName} role={user?.role} pearls={user?.pearls}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-teal-950">LexIsle map</h1>
          <p className="mt-1 text-teal-900/80">Choose an island · stages unlock in order</p>
        </div>
        <Link href="/harbor-check" className="btn-secondary">
          Harbor Check
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {packs.map((pack) => {
          const passedCount = pack.lessons.filter((l) => passedLessonIds.has(l.id)).length;
          return (
            <div key={pack.island.id} className="card-panel relative overflow-hidden">
              <div
                aria-hidden
                className={`pointer-events-none absolute inset-0 ${
                  pack.island.id === "island-6"
                    ? "bg-[radial-gradient(circle_at_70%_20%,#f2cc8f66,transparent_50%),linear-gradient(135deg,#1a4a5c22,#2a7a6c33)]"
                    : pack.island.id === "island-2"
                      ? "bg-[radial-gradient(circle_at_70%_20%,#7ec8c066,transparent_50%),linear-gradient(135deg,#0f5c6e22,#2a9d8f33)]"
                      : "bg-[radial-gradient(circle_at_30%_80%,#f2cc8f55,transparent_45%),linear-gradient(135deg,#1a7a8c22,#0b3d4a18)]"
                }`}
              />
              <div className="relative">
                <p className="text-sm uppercase tracking-widest text-teal-800/70">
                  Island {pack.island.order}
                </p>
                <h2 className="mt-1 font-display text-3xl text-teal-950">{pack.island.title}</h2>
                <p className="mt-2 text-teal-900/80">{pack.island.band}</p>
                <p className="mt-2 text-sm text-teal-900/70">
                  {BLURBS[pack.island.id] ?? pack.island.band}
                </p>
                <p className="mt-3 text-sm text-teal-900/70">
                  {passedCount}/{pack.lessons.length} stages cleared
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href={`/map/${pack.island.id}`} className="btn-primary">
                    Open island
                  </Link>
                  <Link
                    href={`/harbor-check?island=${pack.island.id}`}
                    className="btn-secondary"
                  >
                    Harbor Check
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Shell>
  );
}
