import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/api-auth";
import { DEMO_SLOTS } from "@/lib/constants";
import { dayRange, isPastDate, makeBookingCode, normalizeDateOnly } from "@/lib/booking";

const ACTIVE_SLOT_STATUSES = ["MENUNGGU_KONFIRMASI", "TERKONFIRMASI", "SEDANG_DIKERJAKAN"] as const;

function toDateParam(v: string | null) {
  if (!v) return null;
  return normalizeDateOnly(v) ? v : null;
}

export async function GET(request: Request) {
  const { user, response } = await requireApiRole("CUSTOMER");
  if (response) return response;

  const url = new URL(request.url);
  const date = toDateParam(url.searchParams.get("date"));
  const serviceTypeId = url.searchParams.get("serviceTypeId");

  // If date+serviceTypeId provided, return slot availability for booking form
  if (date && serviceTypeId) {
    const serviceType = await prisma.serviceType.findUnique({
      where: { id: serviceTypeId },
      select: { id: true, name: true, slotCapacity: true, isActive: true },
    });
    if (!serviceType || !serviceType.isActive) {
      return NextResponse.json({ error: "Jenis servis tidak ditemukan." }, { status: 404 });
    }

    const range = dayRange(date)!;
    const grouped = await prisma.booking.groupBy({
      by: ["scheduledTime"],
      where: {
        serviceTypeId,
        scheduledDate: { gte: range.start, lt: range.end },
        status: { in: [...ACTIVE_SLOT_STATUSES] },
      },
      _count: { _all: true },
    });
    const usedMap = new Map(grouped.map((g) => [g.scheduledTime, g._count._all]));

    const slots = DEMO_SLOTS.map((time) => {
      const used = usedMap.get(time) ?? 0;
      const remaining = Math.max(0, serviceType.slotCapacity - used);
      return {
        time,
        capacity: serviceType.slotCapacity,
        used,
        remaining,
        available: remaining > 0 && !isPastDate(date),
      };
    });

    return NextResponse.json({
      date,
      serviceType: { id: serviceType.id, name: serviceType.name, slotCapacity: serviceType.slotCapacity },
      slots,
    });
  }

  // Default: list bookings for current user
  const bookings = await prisma.booking.findMany({
    where: { userId: user.id },
    include: {
      vehicle: { select: { id: true, plateNumber: true, model: true, brand: true } },
      serviceType: { select: { id: true, name: true, durationMinutes: true, price: true } },
      logs: {
        orderBy: { createdAt: "asc" },
        include: { actor: { select: { id: true, name: true, role: true } } },
      },
    },
    orderBy: [{ scheduledDate: "desc" }, { scheduledTime: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ bookings });
}

export async function POST(request: Request) {
  const { user, response } = await requireApiRole("CUSTOMER");
  if (response) return response;

  const body = await request.json().catch(() => ({}));
  const vehicleId = String(body?.vehicleId ?? "").trim();
  const serviceTypeId = String(body?.serviceTypeId ?? "").trim();
  const date = String(body?.date ?? "").trim(); // YYYY-MM-DD
  const time = String(body?.time ?? "").trim(); // HH:mm
  const complaint = String(body?.complaint ?? "").trim();

  if (!vehicleId || !serviceTypeId || !date || !time) {
    return NextResponse.json({ error: "Kendaraan, jenis servis, tanggal, dan jam wajib dipilih." }, { status: 400 });
  }

  const normalizedDate = normalizeDateOnly(date);
  if (!normalizedDate) {
    return NextResponse.json({ error: "Format tanggal tidak valid." }, { status: 400 });
  }
  if (isPastDate(date)) {
    return NextResponse.json({ error: "Tanggal booking tidak boleh di masa lalu." }, { status: 400 });
  }
  if (!DEMO_SLOTS.includes(time as (typeof DEMO_SLOTS)[number])) {
    return NextResponse.json({ error: "Slot jam tidak valid." }, { status: 400 });
  }

  // Ownership + existence checks
  const [vehicle, serviceType] = await Promise.all([
    prisma.vehicle.findFirst({ where: { id: vehicleId, userId: user.id }, select: { id: true, plateNumber: true, model: true } }),
    prisma.serviceType.findUnique({ where: { id: serviceTypeId }, select: { id: true, name: true, slotCapacity: true, isActive: true } }),
  ]);

  if (!vehicle) return NextResponse.json({ error: "Kendaraan tidak ditemukan atau bukan milik Anda." }, { status: 404 });
  if (!serviceType || !serviceType.isActive) return NextResponse.json({ error: "Jenis servis tidak tersedia." }, { status: 400 });

  const range = dayRange(date)!;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Count active bookings in the same slot for this service type
      const used = await tx.booking.count({
        where: {
          serviceTypeId,
          scheduledDate: { gte: range.start, lt: range.end },
          scheduledTime: time,
          status: { in: [...ACTIVE_SLOT_STATUSES] },
        },
      });

      if (used >= serviceType.slotCapacity) {
        return { conflict: true as const };
      }

      // Prevent duplicate active booking for same vehicle + slot
      const existingVehicleBooking = await tx.booking.findFirst({
        where: {
          vehicleId,
          scheduledDate: { gte: range.start, lt: range.end },
          scheduledTime: time,
          status: { in: [...ACTIVE_SLOT_STATUSES] },
        },
        select: { id: true },
      });
      if (existingVehicleBooking) {
        return { duplicate: true as const };
      }

      // Retry-safe booking code (unique constraint still applies)
      let bookingCode = makeBookingCode();
      for (let i = 0; i < 5; i++) {
        const taken = await tx.booking.findUnique({ where: { bookingCode }, select: { id: true } });
        if (!taken) break;
        bookingCode = makeBookingCode();
      }

      const booking = await tx.booking.create({
        data: {
          bookingCode,
          userId: user.id,
          vehicleId,
          serviceTypeId,
          scheduledDate: normalizedDate,
          scheduledTime: time,
          status: "MENUNGGU_KONFIRMASI",
          complaint: complaint || null,
        },
      });

      await tx.bookingLog.create({
        data: {
          bookingId: booking.id,
          actorId: user.id,
          fromStatus: null,
          toStatus: "MENUNGGU_KONFIRMASI",
          note: "Booking dibuat oleh customer.",
        },
      });

      await tx.notification.create({
        data: {
          userId: user.id,
          bookingId: booking.id,
          type: "BOOKING_CREATED",
          title: "Booking berhasil dibuat",
          message: `Booking ${booking.bookingCode} untuk ${vehicle.model} (${vehicle.plateNumber}) pada ${date} ${time} menunggu konfirmasi admin.`,
        },
      });

      return { booking };
    });

    if ("conflict" in result) {
      return NextResponse.json({ error: "Slot sudah penuh untuk jenis servis dan jam tersebut. Silakan pilih slot lain." }, { status: 409 });
    }
    if ("duplicate" in result) {
      return NextResponse.json({ error: "Kendaraan ini sudah memiliki booking aktif pada slot yang sama." }, { status: 409 });
    }

    return NextResponse.json({ booking: "booking" in result ? result.booking : null }, { status: 201 });
  } catch (err) {
    console.error("Create booking error", err);
    return NextResponse.json({ error: "Gagal membuat booking." }, { status: 500 });
  }
}
