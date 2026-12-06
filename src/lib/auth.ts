import { cookies } from "next/headers";
import { prisma } from "./db";

export const SESSION_COOKIE = "lexisle_uid";

export async function getSessionUser() {
  const jar = await cookies();
  const uid = jar.get(SESSION_COOKIE)?.value;
  if (!uid) return null;
  return prisma.user.findUnique({ where: { id: uid } });
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw new Error("Not signed in");
  return user;
}
