import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Shell } from "@/components/ui/Shell";
import { getSessionUser } from "@/lib/auth";
import { TEMPLATE_TITLES, getLesson, READING_TEMPLATES, SPELLING_TEMPLATES } from "@/lib/content";
import { isLessonUnlocked, nextPlayableGame } from "@/lib/course";
import { prisma } from "@/lib/db";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/");
  const { lessonId } = await params;
  const lesson = getLesson(lessonId);
  if (!lesson) notFound();

  const allProgress = await prisma.lessonProgress.findMany({
    where: { studentId: user.id },
  });
  const progressByLesson = Object.fromEntries(allProgress.map((p) => [p.lessonId, p]));
  if (!isLessonUnlocked(lessonId, progressByLesson)) {
    redirect("/map");
  }

  const progress = progressByLesson[lessonId];
  const activities = JSON.parse(progress?.activitiesJson || "{}") as Record<
    string,
    { score: number; passed: boolean }
  >;
  const nextGame = nextPlayableGame(lesson, activities);
  const cleared = !!progress?.passedAt;

  return (
    <Shell name={user.displayName} role={user.role} pearls={user.pearls}>
      <Link href="/map" className="text-sm text-teal-800 underline">
        ← Tidechoir Cay map
      </Link>
      <p className="mt-3 text-sm uppercase tracking-widest text-teal-800/70">
        Island 6 · Stage {lesson.order}
      </p>
      <h1 className="font-display text-4xl text-teal-950">{lesson.title}</h1>
      <p className="mt-1 text-teal-900/75">
        {lesson.skillTags.join(" · ")}
        {cleared ? " · Stage cleared" : ""}
      </p>

      <section className="card-panel mt-6">
        <h2 className="font-display text-xl">Strategy</h2>
        {lesson.strategy.cards.map((card) => (
          <div key={card.id} className="mt-3 rounded-xl bg-sand-50 p-4">
            <h3 className="font-semibold text-teal-950">{card.title}</h3>
            <p className="mt-1 text-teal-900/80">{card.body}</p>
          </div>
        ))}
        {lesson.wordSet.words.length > 0 && (
          <p className="mt-3 text-sm text-teal-900/70">
            Words this stage: {lesson.wordSet.words.join(", ")}
          </p>
        )}
      </section>

      {nextGame && !cleared && (
        <div className="mt-6">
          <Link href={`/play/${lesson.id}/${nextGame}`} className="btn-primary inline-block">
            Play next: {TEMPLATE_TITLES[nextGame] ?? nextGame}
          </Link>
        </div>
      )}

      <section className="mt-6">
        <h2 className="font-display text-xl text-teal-950">Stage games</h2>
        <p className="mt-1 text-sm text-teal-900/70">
          Each game is a different play style. Pass all required (≥ 8/10) to clear the stage and unlock
          the next.
        </p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {lesson.games.map((g) => {
            const done = activities[g.templateId];
            const track = READING_TEMPLATES.has(g.templateId)
              ? "Reading"
              : SPELLING_TEMPLATES.has(g.templateId)
                ? "Spelling"
                : "Practice";
            return (
              <li key={g.templateId}>
                <Link
                  href={`/play/${lesson.id}/${g.templateId}`}
                  className="card-panel block hover:border-teal-700/40"
                >
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold">
                      {TEMPLATE_TITLES[g.templateId] ?? g.templateId}
                    </span>
                    {done?.passed ? (
                      <span className="text-sm text-teal-700">✓ {done.score}/10</span>
                    ) : done ? (
                      <span className="text-sm text-coral-700">{done.score}/10</span>
                    ) : (
                      <span className="text-sm text-teal-900/50">Play</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-teal-900/60">
                    {track}
                    {g.required ? " · required · pass ≥ 8" : ""}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </Shell>
  );
}
