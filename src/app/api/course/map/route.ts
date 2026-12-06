import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  if (user.role !== "student") {
    return NextResponse.json({ error: "Student only" }, { status: 403 });
  }

  const progress = await prisma.lessonProgress.findMany({
    where: { studentId: user.id },
  });
  const progressByLesson = Object.fromEntries(progress.map((p) => [p.lessonId, p]));

  return NextResponse.json({
    progressByLesson,
    pearls: user.pearls,
    user: {
      id: user.id,
      role: user.role,
      displayName: user.displayName,
      pearls: user.pearls,
    },
  });
}
