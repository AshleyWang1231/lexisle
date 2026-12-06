"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function HomePage() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function login(role: "student" | "teacher") {
    setBusy(role);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      router.push(role === "teacher" ? "/desk" : "/map");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed");
      setBusy(null);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,#f2cc8f88,transparent_45%),radial-gradient(circle_at_80%_20%,#7ec8c066,transparent_40%),linear-gradient(180deg,#1a4a5c_0%,#2a7a6c_45%,#e8d5a8_100%)]"
      />
      <div className="relative mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
        <p className="mb-2 text-sm uppercase tracking-[0.25em] text-sand-100/80">Island 6 course</p>
        <h1 className="font-display text-6xl leading-none text-sand-50 md:text-7xl">LexIsle</h1>
        <p className="mt-2 font-display text-3xl text-sand-100/90">Tidechoir Cay</p>
        <p className="mt-4 max-w-xl text-lg text-sand-100/90">
          Long vowels, patterns, soft c/g, suffixes → play each stage&apos;s games → clear (≥8/10) to unlock
          the next. Home → Island map → Stage → Games.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <button
            type="button"
            className="btn-primary bg-coral-600 hover:bg-coral-700"
            disabled={!!busy}
            onClick={() => login("student")}
          >
            {busy === "student" ? "Entering…" : "Play Island 6"}
          </button>
          <button
            type="button"
            className="btn-secondary border-sand-100/40 bg-white/15 text-sand-50 hover:bg-white/25"
            disabled={!!busy}
            onClick={() => login("teacher")}
          >
            {busy === "teacher" ? "Entering…" : "Open Teacher Desk"}
          </button>
        </div>
        {error && <p className="mt-4 text-sand-50">{error}</p>}
        <p className="mt-8 text-sm text-sand-100/70">
          Demo login — no password. Tidechoir Cay · long-vowels-patterns-affixes band.
        </p>
      </div>
    </div>
  );
}
