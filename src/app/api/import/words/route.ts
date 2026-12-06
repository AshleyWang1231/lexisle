import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { upsertSrsFromWords } from "@/lib/progress";

function parseWords(raw: string): { word: string; definition?: string }[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];

  const out: { word: string; definition?: string }[] = [];
  const first = lines[0].toLowerCase();
  const hasHeader = first.includes("word");
  const start = hasHeader ? 1 : 0;

  for (let i = start; i < lines.length; i++) {
    const line = lines[i];
    let word = "";
    let definition: string | undefined;
    if (line.includes(",")) {
      const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      word = cols[0] ?? "";
      definition = cols[1] || undefined;
    } else {
      word = line.split(/[,\s]+/)[0] ?? "";
    }
    word = word.toLowerCase().normalize("NFC");
    if (word.length < 1 || word.length > 32) continue;
    if (!/^[\p{L}'-]+$/u.test(word)) continue;
    if (out.some((w) => w.word === word)) continue;
    out.push({ word, definition });
  }
  return out;
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user || (user.role !== "teacher" && user.role !== "parent")) {
    return NextResponse.json({ error: "Teacher login required" }, { status: 401 });
  }

  const body = await req.json();
  const previewOnly = !!body.preview;
  const name = (body.name as string) || "Imported list";
  const text = (body.text as string) || "";
  const words = parseWords(text);

  if (previewOnly) {
    return NextResponse.json({
      count: words.length,
      preview: words.slice(0, 20),
      errors: words.length === 0 ? ["No valid words found"] : [],
    });
  }

  if (words.length === 0) {
    return NextResponse.json({ error: "No valid words" }, { status: 400 });
  }

  const list = await prisma.wordList.create({
    data: {
      name,
      classId: user.classId,
      ownerId: user.id,
      items: {
        create: words.map((w) => ({
          word: w.word,
          definition: w.definition,
          skill: "both",
        })),
      },
    },
    include: { items: true },
  });

  const students = user.classId
    ? await prisma.user.findMany({
        where: { classId: user.classId, role: "student" },
      })
    : [];

  for (const student of students) {
    await upsertSrsFromWords(
      student.id,
      words.map((w) => w.word),
      "both",
      "import",
      list.id,
    );
  }

  return NextResponse.json({
    ok: true,
    listId: list.id,
    count: list.items.length,
    seededStudents: students.length,
  });
}
