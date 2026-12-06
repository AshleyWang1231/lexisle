import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const cards = await prisma.srsCard.findMany({
    where: { studentId: user.id, dueAt: { lte: new Date() } },
    orderBy: { dueAt: "asc" },
    take: 20,
  });

  return NextResponse.json({ cards });
}
