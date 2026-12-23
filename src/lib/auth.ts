import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, verifySessionToken, type SessionUser, type SessionRole } from "@/lib/session";

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  // Confirm user still exists in DB (demo/local app; keeps session honest)
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { id: true, name: true, email: true, role: true },
  });
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as SessionRole,
  } satisfies SessionUser;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(role: SessionRole) {
  const user = await requireUser();
  if (user.role !== role) {
    redirect(user.role === "ADMIN" ? "/admin" : "/customer");
  }
  return user;
}

export type { SessionUser, SessionRole };
