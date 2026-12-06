"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "@/components/ui/Shell";

type Row = {
  id: string;
  displayName: string | null;
  pearls: number;
  minutesSpent: number;
  lessonsPassed: number;
  lessonsStarted: number;
  activitiesCompleted: number;
  srsDue: number;
  targets: { lessonId: string; track: string; title: string }[];
  lastHarbor: { track: string; score: number; maxScore: number } | null;
};

export default function DeskPage() {
  const [user, setUser] = useState<{ displayName?: string; role?: string } | null>(null);
  const [className, setClassName] = useState("");
  const [students, setStudents] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user));
    fetch("/api/teacher/summary")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed");
        setClassName(d.className);
        setStudents(d.students);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <Shell name={user?.displayName} role={user?.role ?? "teacher"}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl text-teal-950">Teacher Desk</h1>
          <p className="mt-1 text-teal-900/80">{className || "Class progress"}</p>
        </div>
        <Link href="/import" className="btn-primary">
          Import word list
        </Link>
      </div>

      {error && <p className="mt-4 text-coral-700">{error}</p>}

      <div className="mt-8 overflow-x-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-teal-900/20 text-teal-900/70">
              <th className="py-2 pr-4">Student</th>
              <th className="py-2 pr-4">Pearls</th>
              <th className="py-2 pr-4">Minutes</th>
              <th className="py-2 pr-4">Lessons</th>
              <th className="py-2 pr-4">Activities</th>
              <th className="py-2 pr-4">SRS due</th>
              <th className="py-2 pr-4">Targets</th>
              <th className="py-2">Harbor</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id} className="border-b border-teal-900/10">
                <td className="py-3 pr-4 font-semibold">{s.displayName}</td>
                <td className="py-3 pr-4">{s.pearls}</td>
                <td className="py-3 pr-4">{s.minutesSpent}</td>
                <td className="py-3 pr-4">
                  {s.lessonsPassed}/{s.lessonsStarted}
                </td>
                <td className="py-3 pr-4">{s.activitiesCompleted}</td>
                <td className="py-3 pr-4">{s.srsDue}</td>
                <td className="py-3 pr-4">
                  {s.targets.length
                    ? s.targets.map((t) => `${t.title} (${t.track[0]})`).join(", ")
                    : "—"}
                </td>
                <td className="py-3">
                  {s.lastHarbor
                    ? `${s.lastHarbor.track} ${s.lastHarbor.score}/${s.lastHarbor.maxScore}`
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}
