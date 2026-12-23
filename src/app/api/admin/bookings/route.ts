import { NextResponse } from "next/server";
import { BookingStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/api-auth";
import { BOOKING_STATUS_LABEL, DEMO_SLOTS, MECHANIC_OPTIONS, STALL_OPTIONS } from "@/lib/constants";
import { makeBookingCode, normalizeDateOnly } from "@/lib/booking";

const ALLOWED_CREATE_STATUS = ["MENUNGGU_KONFIRMASI", "TERKONFIRMASI"] as const;

export async function GET(request: Request) {
  const { response } = await requireApiRole("ADMIN");
  if (response) return response;

  const url = new URL(request.url);
  const status = String(url.searchParams.get("status") ?? "").trim();
  const q = String(url.searchParams.get("q") ?? "").trim();
  const date = String(url.searchParams.get("date") ?? "").trim();

  const where: Prisma.BookingWhereInput = {};
  if (status && status in BOOKING_STATUS_LABEL) where.status = status as BookingStatus;
  if (date) {
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
    if (normalized) {
      const start = new Date(`${normalized}T00:00:00`);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      where.scheduledDate = { gte: start, lt: end };
    }
  }
  if (q) {
    where.OR = [
      { bookingCode: { contains: q } },
      { vehicle: { plateNumber: { contains: q } } },
      { user: { name: { contains: q } } },
      { user: { email: { contains: q } } },
    ];
  }

  const [bookings, customers, serviceTypes] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        vehicle: { select: { id: true, plateNumber: true, model: true, brand: true, color: true, year: true } },
        serviceType: { select: { id: true, name: true, durationMinutes: true, price: true, slotCapacity: true } },
        logs: {
          orderBy: { createdAt: "asc" },
          include: { actor: { select: { id: true, name: true, role: true } } },
        },
      },
      orderBy: [{ scheduledDate: "desc" }, { scheduledTime: "desc" }, { createdAt: "desc" }],
      take: 300,
    }),
    prisma.user.findMany({
      where: { role: "CUSTOMER" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        vehicles: {
          select: { id: true, plateNumber: true, brand: true, model: true, year: true, color: true },
          orderBy: { plateNumber: "asc" },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.serviceType.findMany({
      where: { isActive: true },
      select: { id: true, name: true, durationMinutes: true, price: true, slotCapacity: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return NextResponse.json({ bookings, customers, serviceTypes });
}

export async function POST(request: Request) {
  const { user, response } = await requireApiRole("ADMIN");
  if (response) return response;

  const body = await request.json().catch(() => ({}));
  const customerId = String(body?.customerId ?? "").trim();
  const vehicleId = String(body?.vehicleId ?? "").trim();
  const serviceTypeId = String(body?.serviceTypeId ?? "").trim();
  const date = String(body?.date ?? "").trim();
  const time = String(body?.time ?? "").trim();
  const complaint = String(body?.complaint ?? "").trim();
  const rawStatus = String(body?.status ?? "TERKONFIRMASI").trim();
  const stall = String(body?.stall ?? "").trim();
  const mechanic = String(body?.mechanic ?? "").trim();

  if (!customerId || !vehicleId || !serviceTypeId) {
    return NextResponse.json({ error: "Customer, kendaraan, dan jenis servis wajib dipilih." }, { status: 400 });
  }
  const scheduledDate = normalizeDateOnly(date);
  if (!scheduledDate) {
    return NextResponse.json({ error: "Tanggal antrean tidak valid (format YYYY-MM-DD)." }, { status: 400 });
  }
  if (!(DEMO_SLOTS as readonly string[]).includes(time)) {
    return NextResponse.json({ error: "Jam antrean tidak tersedia." }, { status: 400 });
  }
  if (complaint.length > 500) {
    return NextResponse.json({ error: "Keluhan maksimal 500 karakter." }, { status: 400 });
  }
  if (!(ALLOWED_CREATE_STATUS as readonly string[]).includes(rawStatus)) {
    return NextResponse.json({ error: "Status awal antrean tidak valid." }, { status: 400 });
  }
  if (stall && !(STALL_OPTIONS as readonly string[]).includes(stall)) {
    return NextResponse.json({ error: "Stall tidak valid." }, { status: 400 });
  }
  if (mechanic && !(MECHANIC_OPTIONS as readonly string[]).includes(mechanic)) {
    return NextResponse.json({ error: "Mekanik tidak valid." }, { status: 400 });
  }

  const [vehicle, serviceType] = await Promise.all([
    prisma.vehicle.findFirst({
      where: { id: vehicleId, userId: customerId },
      select: { id: true, model: true, plateNumber: true },
    }),
    prisma.serviceType.findUnique({
      where: { id: serviceTypeId },
      select: { id: true, name: true, slotCapacity: true, isActive: true },
    }),
  ]);
  if (!vehicle) {
    return NextResponse.json({ error: "Kendaraan tidak ditemukan untuk customer tersebut." }, { status: 400 });
  }
  if (!serviceType || !serviceType.isActive) {
    return NextResponse.json({ error: "Jenis servis tidak ditemukan atau sudah nonaktif." }, { status: 400 });
  }

  if (rawStatus === "TERKONFIRMASI") {
    const rangeStart = new Date(scheduledDate);
    const rangeEnd = new Date(scheduledDate);
    rangeEnd.setDate(rangeEnd.getDate() + 1);
    const used = await prisma.booking.count({
      where: {
        serviceTypeId,
        scheduledDate: { gte: rangeStart, lt: rangeEnd },
        scheduledTime: time,
        status: { in: ["TERKONFIRMASI", "SEDANG_DIKERJAKAN"] },
      },
    });
    if (used >= serviceType.slotCapacity) {
      return NextResponse.json(
        {
          error: `Slot ${serviceType.name} pada ${date} pukul ${time} sudah penuh (${used}/${serviceType.slotCapacity}). Pilih jam lain atau simpan sebagai Menunggu Konfirmasi.`,
        },
        { status: 409 },
      );
    }
  }

  const status = rawStatus as BookingStatus;

  try {
    const created = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.create({
        data: {
          bookingCode: makeBookingCode(),
          userId: customerId,
          vehicleId,
          serviceTypeId,
          scheduledDate,
          scheduledTime: time,
          status,
          complaint: complaint || null,
          adminNote: status === "TERKONFIRMASI" ? "Antrean ditambahkan oleh admin." : null,
          stall: stall || null,
          mechanic: mechanic || null,
        },
      });

      await tx.bookingLog.create({
        data: {
          bookingId: booking.id,
          actorId: user.id,
          fromStatus: null,
          toStatus: status,
          note:
            status === "TERKONFIRMASI"
              ? "Antrean ditambahkan oleh admin dan langsung dikonfirmasi."
              : "Antrean ditambahkan oleh admin (menunggu konfirmasi).",
        },
      });

      await tx.notification.create({
        data: {
          userId: customerId,
          bookingId: booking.id,
          type: status === "TERKONFIRMASI" ? "BOOKING_CONFIRMED" : "BOOKING_CREATED",
          title: status === "TERKONFIRMASI" ? "Antrean servis dikonfirmasi" : "Antrean servis dibuat",
          message: `Booking ${booking.bookingCode} (${vehicle.model} ${vehicle.plateNumber}) untuk ${serviceType.name} dijadwalkan ${date} pukul ${time} WIB.`,
        },
      });

      return booking;
    });

    return NextResponse.json({ booking: created }, { status: 201 });
  } catch (err: unknown) {
    console.error("Create queue entry error", err);
    return NextResponse.json({ error: "Gagal menambahkan antrean servis." }, { status: 500 });
  }
}
