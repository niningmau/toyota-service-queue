import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/api-auth";
import { dayRange } from "@/lib/booking";

function csvEscape(value: unknown) {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function dateOnly(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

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
      user: { select: { name: true, email: true } },
      vehicle: { select: { plateNumber: true, model: true } },
      serviceType: { select: { name: true, price: true } },
    },
    orderBy: [{ scheduledDate: "asc" }, { scheduledTime: "asc" }],
  });

  const header = [
    "booking_code",
    "customer_name",
    "customer_email",
    "plate_number",
    "vehicle_model",
    "service_type",
    "scheduled_date",
    "scheduled_time",
    "status",
    "complaint",
    "admin_note",
    "cancelled_by",
    "estimated_price",
    "created_at",
  ];

  const rows = bookings.map((b) => [
    b.bookingCode,
    b.user.name,
    b.user.email,
    b.vehicle.plateNumber,
    b.vehicle.model,
    b.serviceType.name,
    dateOnly(b.scheduledDate),
    b.scheduledTime,
    b.status,
    b.complaint,
    b.adminNote,
    b.cancelledBy,
    b.serviceType.price,
    b.createdAt.toISOString(),
  ]);

  const csv = "\uFEFF" + [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n");
  const suffix = `${from || "all"}_${to || "all"}${status ? "_" + status : ""}`.replace(/[^a-zA-Z0-9_-]/g, "-");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="toyota-servicequeue-bookings-${suffix}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
