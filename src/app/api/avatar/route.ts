import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const body = await req.json();
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      avatarColor: String(body.avatarColor || user.avatarColor),
      avatarShape: String(body.avatarShape || user.avatarShape),
    },
  });
  return NextResponse.json({
    ok: true,
    avatarColor: updated.avatarColor,
    avatarShape: updated.avatarShape,
  });
}
