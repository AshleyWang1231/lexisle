"use client";

import { useEffect, useState } from "react";
import { Shell } from "@/components/ui/Shell";

const SAMPLE = `word,definition,phonemes,lessonHint
ship,a boat that travels on water,sh-i-p,
crab,a sea animal with claws,c-r-a-b,
reef,rocks under the sea,r-ee-f,
tide,the rise and fall of the sea,t-i-de,
pearl,a shiny gem from an oyster,p-ear-l,
shell,hard cover of a sea snail,sh-e-ll,
wave,moving water on the shore,w-a-ve,
sand,tiny grains on the beach,s-a-n-d,`;

export default function ImportPage() {
  const [user, setUser] = useState<{ displayName?: string; role?: string } | null>(null);
  const [text, setText] = useState(SAMPLE);
  const [name, setName] = useState("Harbor word list");
  const [preview, setPreview] = useState<{ count: number; preview: { word: string }[] } | null>(
    null,
  );
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user));
  }, []);

  async function runPreview() {
    const res = await fetch("/api/import/words", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, preview: true }),
    });
    setPreview(await res.json());
  }

  async function commit() {
    const res = await fetch("/api/import/words", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, name, preview: false }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || "Import failed");
      return;
    }
    setMessage(
      `Imported ${data.count} words → seeded SRS for ${data.seededStudents} student(s).`,
    );
  }

  return (
    <Shell name={user?.displayName} role={user?.role ?? "teacher"}>
      <h1 className="font-display text-4xl text-teal-950">Import words</h1>
      <p className="mt-2 text-teal-900/80">CSV or paste — seeds Pearl Practice cards for the class.</p>

      <div className="card-panel mt-6 space-y-4">
        <label className="block">
          <span className="text-sm">List name</span>
          <input className="input mt-1 w-full" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block">
          <span className="text-sm">CSV / paste</span>
          <textarea
            className="input mt-1 min-h-[220px] w-full font-mono text-sm"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={runPreview}>
            Preview
          </button>
          <button type="button" className="btn-primary" onClick={commit}>
            Import & seed SRS
          </button>
        </div>
        {preview && (
          <p className="text-sm">
            {preview.count} valid words. Sample:{" "}
            {preview.preview.map((w) => w.word).join(", ")}
          </p>
        )}
        {message && <p className="font-semibold text-teal-800">{message}</p>}
      </div>
    </Shell>
  );
}
