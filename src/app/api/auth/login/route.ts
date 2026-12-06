import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const role = body.role === "teacher" ? "teacher" : "student";
  const email =
    role === "teacher" ? "teacher@lexisle.demo" : "student@lexisle.demo";
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.json({ error: "Demo user missing — run seed" }, { status: 500 });
  }
  const res = NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      role: user.role,
      displayName: user.displayName,
      pearls: user.pearls,
    },
  });
  res.cookies.set(SESSION_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
