"use client";

import { useState } from "react";
import { go, login } from "@/lib/client-api";
import { isStaticDemo } from "@/lib/static-demo";

const ISLANDS = [
  { id: "island-1", label: "Play Island 1", subtitle: "Coral Cove" },
  { id: "island-2", label: "Play Island 2", subtitle: "Shimmer Shoals" },
  { id: "island-6", label: "Play Island 6", subtitle: "Tidechoir Cay" },
] as const;

export default function HomePage() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function enter(role: "student" | "teacher", islandId?: string) {
    setBusy(islandId ?? role);
    setError(null);
    try {
      await login(role);
      // ponytail: hard nav so static Pages CTAs never soft-route into a no-op
      go(role === "teacher" ? "/desk" : `/map/${islandId ?? "island-1"}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed");
      setBusy(null);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,#7ec8c088,transparent_45%),radial-gradient(circle_at_80%_20%,#f2cc8f66,transparent_40%),linear-gradient(180deg,#0b3d4a_0%,#1a7a8c_45%,#cfe4de_100%)]"
      />
      <div className="relative mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
        <p className="mb-2 text-sm uppercase tracking-[0.25em] text-sand-100/80">
          Structured literacy
        </p>
        <h1 className="font-display text-6xl leading-none text-sand-50 md:text-7xl">LexIsle</h1>
        <p className="mt-4 max-w-xl text-lg text-sand-100/90">
          Coral Cove, Shimmer Shoals, and Tidechoir Cay — original phonics islands with stage maps and
          reading–spelling games.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          {ISLANDS.map((island) => (
            <button
              key={island.id}
              type="button"
              className="btn-primary bg-coral-600 hover:bg-coral-700"
              disabled={!!busy}
              onClick={() => enter("student", island.id)}
            >
              {busy === island.id ? "Entering…" : island.label}
            </button>
          ))}
          <button
            type="button"
            className="btn-secondary border-sand-100/40 bg-white/15 text-sand-50 hover:bg-white/25"
            disabled={!!busy}
            onClick={() => enter("teacher")}
          >
            {busy === "teacher" ? "Entering…" : "Open Teacher Desk"}
          </button>
        </div>
        <p className="mt-3 text-sm text-sand-100/75">
          {ISLANDS.map((i) => i.subtitle).join(" · ")}
        </p>
        {error && <p className="mt-4 text-sand-50">{error}</p>}
        <p className="mt-8 text-sm text-sand-100/70">
          Demo login — no password.
          {isStaticDemo()
            ? " Progress is saved in this browser only (GitHub Pages static demo)."
            : " Full local stack uses SQLite."}
        </p>
      </div>
    </div>
  );
}
