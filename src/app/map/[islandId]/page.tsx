import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Shell } from "@/components/ui/Shell";
import { getSessionUser } from "@/lib/auth";
import { getContentPack, TEMPLATE_TITLES } from "@/lib/content";
import { prisma } from "@/lib/db";

export default async function IslandMapPage({
  params,
}: {
  params: Promise<{ islandId: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.role !== "student") redirect("/desk");

  const { islandId } = await params;
  let pack;
  try {
    pack = getContentPack(islandId);
  } catch {
    notFound();
  }

  const targets = await prisma.target.findMany({
    where: { studentId: user.id, status: "active" },
  });
  const progress = await prisma.lessonProgress.findMany({
    where: { studentId: user.id },
  });
  const challenges = await prisma.challengeAttempt.count({
    where: { studentId: user.id },
  });
  const due = await prisma.srsCard.count({
    where: { studentId: user.id, dueAt: { lte: new Date() } },
  });

  // Island-level lock for Island 2
  if (pack.island.id === "island-2") {
    const island1 = getContentPack("island-1");
    const island1Passed = progress.some(
      (p) => p.passedAt && island1.lessons.some((l) => l.id === p.lessonId),
    );
    if (challenges === 0 && !island1Passed) {
      redirect("/map");
    }
  }

  const targetLessonIds = new Set(targets.map((t) => t.lessonId));
  const progressByLesson = Object.fromEntries(
    progress.map((p) => [p.lessonId, p]),
  );

  const ordered = [...pack.lessons].sort((a, b) => a.order - b.order);

  return (
    <Shell name={user.displayName} role={user.role} pearls={user.pearls}>
      <Link href="/map" className="text-sm text-teal-800 underline">
        ← All islands
      </Link>
      <div className="mb-8 mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-teal-950">
            {pack.island.title}
          </h1>
          <p className="mt-1 text-teal-900/80">
            Island {pack.island.order} · {pack.island.band}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/harbor-check?island=${pack.island.id}`}
            className="btn-primary"
          >
            Harbor Check
          </Link>
          <Link href="/practice" className="btn-secondary">
            Pearl Practice {due > 0 ? `(${due} due)` : ""}
          </Link>
        </div>
      </div>

      {targets.filter((t) => pack.lessons.some((l) => l.id === t.lessonId))
        .length > 0 ? (
        <section className="card-panel mb-8">
          <h2 className="font-display text-xl text-teal-950">My targets</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {targets
              .filter((t) => pack.lessons.some((l) => l.id === t.lessonId))
              .map((t) => {
                const lesson = pack.lessons.find((l) => l.id === t.lessonId);
                return (
                  <li key={`${t.lessonId}-${t.track}`}>
                    <Link
                      href={`/lesson/${t.lessonId}`}
                      className={`inline-block rounded-full px-3 py-1 text-sm ${
                        t.track === "reading"
                          ? "bg-sky-100 text-sky-900"
                          : "bg-pink-100 text-pink-900"
                      }`}
                    >
                      {lesson?.title ?? t.lessonId} · {t.track}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </section>
      ) : (
        <section className="card-panel mb-8">
          <p>
            No targets on this island yet.{" "}
            <Link
              href={`/harbor-check?island=${pack.island.id}`}
              className="underline"
            >
              Complete Harbor Check
            </Link>{" "}
            — or play stages in order below.
          </p>
        </section>
      )}

      <ol className="relative space-y-4 before:absolute before:left-[1.15rem] before:top-3 before:h-[calc(100%-1.5rem)] before:w-0.5 before:bg-teal-800/20">
        {ordered.map((lesson, idx) => {
          const p = progressByLesson[lesson.id];
          const isTarget = targetLessonIds.has(lesson.id);
          const prev = idx > 0 ? ordered[idx - 1] : null;
          const prevPassed = prev
            ? !!progressByLesson[prev.id]?.passedAt
            : true;
          // Sequential unlock within island; targets always open
          const locked = idx > 0 && !prevPassed && !isTarget;
          const templates = lesson.games
            .map((g) => TEMPLATE_TITLES[g.templateId] ?? g.templateId)
            .join(" · ");

          const inner = (
            <>
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-xl text-teal-950">
                  <span className="mr-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-teal-900 text-sm text-sand-50">
                    {lesson.order}
                  </span>
                  {lesson.title}
                </h3>
                {p?.passedAt ? (
                  <span className="text-sm text-teal-700">Passed</span>
                ) : locked ? (
                  <span className="text-sm text-teal-900/50">Locked</span>
                ) : isTarget ? (
                  <span className="text-sm text-coral-700">Target</span>
                ) : null}
              </div>
              <p className="mt-2 pl-10 text-sm text-teal-900/70">{templates}</p>
              <p className="mt-2 pl-10 text-xs text-teal-900/60">
                Reading {p?.readingDone ? "✓" : "○"} · Spelling{" "}
                {p?.spellingDone ? "✓" : "○"}
              </p>
            </>
          );

          return (
            <li key={lesson.id} className="relative pl-0">
              {locked ? (
                <div className="card-panel ml-0 opacity-60">{inner}</div>
              ) : (
                <Link
                  href={`/lesson/${lesson.id}`}
                  className={`card-panel block transition hover:-translate-y-0.5 hover:border-teal-700/40 ${
                    isTarget ? "ring-2 ring-coral-600/40" : ""
                  }`}
                >
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </Shell>
  );
}
