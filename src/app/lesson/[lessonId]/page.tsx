import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Shell } from "@/components/ui/Shell";
import { getSessionUser } from "@/lib/auth";
import { getLesson, getPackForLesson, TEMPLATE_TITLES } from "@/lib/content";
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
  const pack = getPackForLesson(lessonId);

  const progress = await prisma.lessonProgress.findUnique({
    where: { studentId_lessonId: { studentId: user.id, lessonId } },
  });
  const activities = JSON.parse(progress?.activitiesJson || "{}") as Record<
    string,
    { score: number; passed: boolean }
  >;

  const mapHref = pack ? `/map/${pack.island.id}` : "/map";

  return (
    <Shell name={user.displayName} role={user.role} pearls={user.pearls}>
      <Link href={mapHref} className="text-sm text-teal-800 underline">
        ← Back to {pack?.island.title ?? "map"}
      </Link>
      <h1 className="mt-3 font-display text-4xl text-teal-950">{lesson.title}</h1>

      <section className="card-panel mt-6">
        <h2 className="font-display text-xl">Strategy</h2>
        {lesson.strategy.cards.map((card) => (
          <div key={card.id} className="mt-3 rounded-xl bg-sand-50 p-4">
            <h3 className="font-semibold text-teal-950">{card.title}</h3>
            <p className="mt-1 text-teal-900/80">{card.body}</p>
          </div>
        ))}
      </section>

      <section className="mt-6">
        <h2 className="font-display text-xl text-teal-950">Games</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {lesson.games.map((g) => {
            const done = activities[g.templateId];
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
                  {g.required && <p className="mt-1 text-xs text-teal-900/60">Required · pass ≥ 8</p>}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </Shell>
  );
}
