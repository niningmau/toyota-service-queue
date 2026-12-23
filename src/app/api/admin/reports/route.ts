import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/api-auth";
import { dayRange } from "@/lib/booking";

export async function GET(request: Request) {
  const { response } = await requireApiRole("ADMIN");
  if (response) return response;

  const url = new URL(request.url);
  const status = String(url.searchParams.get("status") ?? "").trim();
  const from = String(url.searchParams.get("from") ?? "").trim();
  const to = String(url.searchParams.get("to") ?? "").trim();

  const where: any = {};
  if (status) where.status = status;

  const rangeStart = from ? dayRange(from)?.start ?? null : null;
  const rangeEnd = to ? dayRange(to)?.end ?? null : null;
  if (rangeStart || rangeEnd) {
    where.scheduledDate = {
      ...(rangeStart ? { gte: rangeStart } : {}),
      ...(rangeEnd ? { lt: rangeEnd } : {}),
    };
  }

  const bookings = await prisma.booking.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true } },
      vehicle: { select: { plateNumber: true, model: true, brand: true } },
      serviceType: { select: { name: true } },
    },
    orderBy: [{ scheduledDate: "desc" }, { scheduledTime: "desc" }],
    take: 1000,
  });

  const perStatus = await prisma.booking.groupBy({
    by: ["status"],
    _count: { _all: true },
  });

  return NextResponse.json({
    filters: { status, from, to },
    summary: {
      total: bookings.length,
      perStatus: perStatus.map((p) => ({ status: p.status, count: p._count._all })),
    },
    bookings,
  });
}
