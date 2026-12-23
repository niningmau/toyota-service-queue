import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/api-auth";

export async function GET(request: Request) {
  const { user, response } = await requireApiRole("CUSTOMER");
  if (response) return response;

  const url = new URL(request.url);
  const unreadOnly = url.searchParams.get("unread") === "1";

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id, ...(unreadOnly ? { isRead: false } : {}) },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      booking: { select: { id: true, bookingCode: true, status: true } },
    },
  });

  return NextResponse.json({ notifications });
}

export async function PATCH(request: Request) {
  const { user, response } = await requireApiRole("CUSTOMER");
  if (response) return response;

  const body = await request.json().catch(() => ({}));
  const markAll = body?.markAll === true;
  const ids = Array.isArray(body?.ids) ? body.ids.map(String).filter(Boolean) : [];

  if (!markAll && ids.length === 0) {
    return NextResponse.json({ error: "Pilih notifikasi yang akan ditandai." }, { status: 400 });
  }

  const result = await prisma.notification.updateMany({
    where: {
      userId: user.id,
      ...(markAll ? { isRead: false } : { id: { in: ids } }),
    },
    data: { isRead: true },
  });

  return NextResponse.json({ ok: true, updated: result.count });
}
