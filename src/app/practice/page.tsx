"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { Shell } from "@/components/ui/Shell";

const PhaserGameHost = dynamic(() => import("@/components/games/PhaserGameHost"), {
  ssr: false,
});

type Card = { id: string; orthography: string; skillTag: string };

export default function PracticePage() {
  const [user, setUser] = useState<{ displayName?: string; role?: string; pearls?: number } | null>(
    null,
  );
  const [cards, setCards] = useState<Card[]>([]);
  const [done, setDone] = useState(false);

  const load = useCallback(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user));
    fetch("/api/srs/due")
      .then((r) => r.json())
      .then((d) => setCards(d.cards ?? []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const words = cards.map((c) => c.orthography);
  const templateId =
    cards[0]?.skillTag === "spelling" ? "spell-surge" : "flash-tide";

  async function onComplete(payload: {
    score: number;
    durationSec: number;
    itemResults: { word: string; correct: boolean }[];
  }) {
    await fetch("/api/game/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        templateId,
        score: payload.score,
        durationSec: payload.durationSec,
        itemResults: payload.itemResults,
        source: "practice",
      }),
    });
    setDone(true);
    load();
  }

  return (
    <Shell name={user?.displayName} role={user?.role} pearls={user?.pearls}>
      <h1 className="font-display text-4xl text-teal-950">Pearl Practice</h1>
      <p className="mt-2 text-teal-900/80">SM-2 due cards · Flash Tide or Spell Surge</p>

      {words.length === 0 ? (
        <div className="card-panel mt-6">
          <p>No cards due. Play lessons or import a word list from Teacher Desk.</p>
        </div>
      ) : done ? (
        <div className="card-panel mt-6 space-y-3">
          <p>Session saved. Pearls updated.</p>
          <button type="button" className="btn-primary" onClick={() => setDone(false)}>
            Practice again
          </button>
        </div>
      ) : (
        <div className="mt-6">
          <p className="mb-3 text-sm text-teal-900/70">{words.length} cards due</p>
          <PhaserGameHost
            templateId={templateId}
            wordSet={{ words }}
            onComplete={onComplete}
          />
        </div>
      )}
    </Shell>
  );
}
