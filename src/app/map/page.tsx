import Link from "next/link";
import { redirect } from "next/navigation";
import { Shell } from "@/components/ui/Shell";
import { getSessionUser } from "@/lib/auth";
import { getAllPacks } from "@/lib/content";
import { prisma } from "@/lib/db";

export default async function WorldMapPage() {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.role !== "student") redirect("/desk");

  const packs = getAllPacks();
  const progress = await prisma.lessonProgress.findMany({
    where: { studentId: user.id },
  });
  const challenges = await prisma.challengeAttempt.count({
    where: { studentId: user.id },
  });
  const due = await prisma.srsCard.count({
    where: { studentId: user.id, dueAt: { lte: new Date() } },
  });

  const passedLessonIds = new Set(
    progress.filter((p) => p.passedAt).map((p) => p.lessonId),
  );

  // Island 2 unlocks after Harbor Check or any Island 1 lesson passed
  const island1 = packs.find((p) => p.island.id === "island-1");
  const island1Passed =
    island1?.lessons.some((l) => passedLessonIds.has(l.id)) ?? false;
  const island2Unlocked = challenges > 0 || island1Passed;

  return (
    <Shell name={user.displayName} role={user.role} pearls={user.pearls}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-teal-950">LexIsle map</h1>
          <p className="mt-1 text-teal-900/80">Choose an island · digraphs open after Harbor Check</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/harbor-check" className="btn-primary">
            Harbor Check
          </Link>
          <Link href="/practice" className="btn-secondary">
            Pearl Practice {due > 0 ? `(${due} due)` : ""}
          </Link>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {packs.map((pack) => {
          const locked =
            pack.island.id === "island-2" && !island2Unlocked;
          const passedCount = pack.lessons.filter((l) =>
            passedLessonIds.has(l.id),
          ).length;
          return (
            <div
              key={pack.island.id}
              className={`card-panel relative overflow-hidden ${
                locked ? "opacity-70" : ""
              }`}
            >
              <div
                aria-hidden
                className={`pointer-events-none absolute inset-0 ${
                  pack.island.id === "island-2"
                    ? "bg-[radial-gradient(circle_at_70%_20%,#7ec8c066,transparent_50%),linear-gradient(135deg,#0f5c6e22,#2a9d8f33)]"
                    : "bg-[radial-gradient(circle_at_30%_80%,#f2cc8f55,transparent_45%),linear-gradient(135deg,#1a7a8c22,#0b3d4a18)]"
                }`}
              />
              <div className="relative">
                <p className="text-sm uppercase tracking-widest text-teal-800/70">
                  Island {pack.island.order}
                </p>
                <h2 className="mt-1 font-display text-3xl text-teal-950">
                  {pack.island.title}
                </h2>
                <p className="mt-2 text-teal-900/80">{pack.island.band}</p>
                <p className="mt-3 text-sm text-teal-900/70">
                  {passedCount}/{pack.lessons.length} lessons passed ·{" "}
                  {pack.lessons.length} stages
                </p>
                {locked ? (
                  <p className="mt-4 text-sm text-coral-800">
                    Locked — finish Harbor Check or pass a Coral Cove lesson to sail here.
                  </p>
                ) : (
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Link
                      href={`/map/${pack.island.id}`}
                      className="btn-primary"
                    >
                      Open island
                    </Link>
                    <Link
                      href={`/harbor-check?island=${pack.island.id}`}
                      className="btn-secondary"
                    >
                      Island Harbor Check
                    </Link>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Shell>
  );
}
