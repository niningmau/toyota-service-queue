import { NextResponse } from "next/server";
import { getCurrentUser, type SessionRole } from "@/lib/auth";

export async function requireApiUser() {
  const user = await getCurrentUser();
  if (!user) {
    return { user: null, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) } as const;
  }
  return { user, response: null } as const;
}

export async function requireApiRole(role: SessionRole) {
  const { user, response } = await requireApiUser();
  if (response) return { user: null, response } as const;
  if (user.role !== role) {
    return {
      user: null,
      response: NextResponse.json({ error: "Forbidden: insufficient role" }, { status: 403 }),
    } as const;
  }
  return { user, response: null } as const;
}
