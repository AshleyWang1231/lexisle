import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ user: null });

  const dueCount = await prisma.srsCard.count({
    where: { studentId: user.id, dueAt: { lte: new Date() } },
  });
  const targets = await prisma.target.findMany({
    where: { studentId: user.id, status: "active" },
  });

  return NextResponse.json({
    user: {
      id: user.id,
      role: user.role,
      name: user.name,
      displayName: user.displayName,
      pearls: user.pearls,
      avatarColor: user.avatarColor,
      avatarShape: user.avatarShape,
      minutesSpent: user.minutesSpent,
      dueCount,
      targetCount: targets.length,
    },
  });
}
