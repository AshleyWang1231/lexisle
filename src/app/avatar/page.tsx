"use client";

import { useEffect, useState } from "react";
import { Shell } from "@/components/ui/Shell";

const COLORS = ["#e07a5f", "#1a7a8c", "#f2cc8f", "#2a9d8f", "#3d405b"];
const SHAPES = ["shell", "fish", "lighthouse", "wave"];

export default function AvatarPage() {
  const [user, setUser] = useState<{
    displayName?: string;
    role?: string;
    pearls?: number;
    avatarColor?: string;
    avatarShape?: string;
  } | null>(null);
  const [color, setColor] = useState(COLORS[0]);
  const [shape, setShape] = useState(SHAPES[0]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        setUser(d.user);
        if (d.user?.avatarColor) setColor(d.user.avatarColor);
        if (d.user?.avatarShape) setShape(d.user.avatarShape);
      });
  }, []);

  async function save() {
    const res = await fetch("/api/avatar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarColor: color, avatarShape: shape }),
    });
    if (res.ok) setSaved(true);
  }

  return (
    <Shell name={user?.displayName} role={user?.role} pearls={user?.pearls}>
      <h1 className="font-display text-4xl text-teal-950">Avatar</h1>
      <p className="mt-2 text-teal-900/80">Simple LexIsle avatar — placeholders only.</p>

      <div className="card-panel mt-6 flex flex-wrap items-center gap-8">
        <div
          className="flex h-32 w-32 items-center justify-center rounded-full text-2xl font-display text-white shadow-inner"
          style={{ background: color }}
          aria-label={`${shape} avatar`}
        >
          {shape[0]?.toUpperCase()}
        </div>
        <div className="space-y-4">
          <div>
            <p className="text-sm mb-2">Color</p>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="h-10 w-10 rounded-full border-2 border-white shadow"
                  style={{ background: c, outline: color === c ? "2px solid #0b3d4a" : undefined }}
                  onClick={() => setColor(c)}
                />
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm mb-2">Shape</p>
            <div className="flex flex-wrap gap-2">
              {SHAPES.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`btn-secondary capitalize ${shape === s ? "ring-2 ring-teal-700" : ""}`}
                  onClick={() => setShape(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <button type="button" className="btn-primary" onClick={save}>
            Save avatar
          </button>
          {saved && <p className="text-sm text-teal-700">Saved.</p>}
        </div>
      </div>
    </Shell>
  );
}
