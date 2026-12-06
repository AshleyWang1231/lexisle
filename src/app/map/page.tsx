import Link from "next/link";
import { redirect } from "next/navigation";
import { Shell } from "@/components/ui/Shell";
import { getSessionUser } from "@/lib/auth";
import { getContentPack } from "@/lib/content";
import { prisma } from "@/lib/db";

export default async function MapPage() {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.role !== "student") redirect("/desk");

  const pack = getContentPack();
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

  const targetLessonIds = new Set(targets.map((t) => t.lessonId));
  const progressByLesson = Object.fromEntries(progress.map((p) => [p.lessonId, p]));

  return (
    <Shell name={user.displayName} role={user.role} pearls={user.pearls}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-teal-950">{pack.island.title}</h1>
          <p className="mt-1 text-teal-900/80">Island 1 · {pack.island.band}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {challenges < 2 && (
            <Link href="/harbor-check" className="btn-primary">
              Take Harbor Check
            </Link>
          )}
          <Link href="/practice" className="btn-secondary">
            Pearl Practice {due > 0 ? `(${due} due)` : ""}
          </Link>
        </div>
      </div>

      {targets.length > 0 ? (
        <section className="card-panel mb-8">
          <h2 className="font-display text-xl text-teal-950">My targets</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {targets.map((t) => {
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
            No targets yet.{" "}
            <Link href="/harbor-check" className="underline">
              Complete Harbor Check
            </Link>{" "}
            to unlock your path — or open any lesson below in free play.
          </p>
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {pack.lessons.map((lesson) => {
          const p = progressByLesson[lesson.id];
          const isTarget = targetLessonIds.has(lesson.id);
          return (
            <Link
              key={lesson.id}
              href={`/lesson/${lesson.id}`}
              className={`card-panel transition hover:-translate-y-0.5 hover:border-teal-700/40 ${
                isTarget ? "ring-2 ring-coral-600/40" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-xl text-teal-950">
                  {lesson.order}. {lesson.title}
                </h3>
                {p?.passedAt ? (
                  <span className="text-sm text-teal-700">Passed</span>
                ) : isTarget ? (
                  <span className="text-sm text-coral-700">Target</span>
                ) : null}
              </div>
              <p className="mt-2 text-sm text-teal-900/70">
                {lesson.games.map((g) => g.templateId).join(" · ")}
              </p>
              <p className="mt-2 text-xs text-teal-900/60">
                Reading {p?.readingDone ? "✓" : "○"} · Spelling {p?.spellingDone ? "✓" : "○"}
              </p>
            </Link>
          );
        })}
      </div>
    </Shell>
  );
}
