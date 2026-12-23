import { NextResponse } from "next/server";
import { BookingStatus, type NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/api-auth";
import { BOOKING_STATUS_LABEL, MECHANIC_OPTIONS, STALL_OPTIONS } from "@/lib/constants";

const ALLOWED: Record<string, string[]> = {
  MENUNGGU_KONFIRMASI: ["TERKONFIRMASI", "DIBATALKAN"],
  TERKONFIRMASI: ["SEDANG_DIKERJAKAN", "DIBATALKAN"],
  SEDANG_DIKERJAKAN: ["SELESAI"],
  SELESAI: [],
  DIBATALKAN: [],
};

const NOTIF_TYPE: Record<string, NotificationType> = {
  TERKONFIRMASI: "BOOKING_CONFIRMED",
  SEDANG_DIKERJAKAN: "BOOKING_IN_PROGRESS",
  SELESAI: "BOOKING_COMPLETED",
  DIBATALKAN: "BOOKING_CANCELLED",
};

const VALID_TO_STATUSES = ["MENUNGGU_KONFIRMASI", "TERKONFIRMASI", "SEDANG_DIKERJAKAN", "SELESAI", "DIBATALKAN"];

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireApiRole("ADMIN");
  if (response) return response;
  const { id } = await ctx.params;

  const body = await request.json().catch(() => ({}));
  const rawStatus = String(body?.status ?? "").trim();
  const note = String(body?.note ?? "").trim();

  // Stall & mekanik bersifat opsional: kalau field tidak dikirim, nilai lama dipertahankan.
  const stallProvided = body?.stall !== undefined;
  const mechanicProvided = body?.mechanic !== undefined;
  const stallInput = stallProvided ? String(body?.stall ?? "").trim() : undefined;
  const mechanicInput = mechanicProvided ? String(body?.mechanic ?? "").trim() : undefined;

  if (rawStatus && !VALID_TO_STATUSES.includes(rawStatus)) {
    return NextResponse.json({ error: "Status tujuan tidak valid." }, { status: 400 });
  }
  if (note.length > 500) {
    return NextResponse.json({ error: "Catatan maksimal 500 karakter." }, { status: 400 });
  }
  if (stallInput && !(STALL_OPTIONS as readonly string[]).includes(stallInput)) {
    return NextResponse.json({ error: "Stall tidak valid." }, { status: 400 });
  }
  if (mechanicInput && !(MECHANIC_OPTIONS as readonly string[]).includes(mechanicInput)) {
    return NextResponse.json({ error: "Mekanik tidak valid." }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true } },
      vehicle: { select: { model: true, plateNumber: true } },
      serviceType: { select: { name: true } },
    },
  });
  if (!booking) return NextResponse.json({ error: "Booking tidak ditemukan." }, { status: 404 });

  const fromStatus = booking.status;
  const statusChanging = Boolean(rawStatus) && rawStatus !== fromStatus;
  const nextStall = stallProvided ? stallInput || null : booking.stall;
  const nextMechanic = mechanicProvided ? mechanicInput || null : booking.mechanic;
  const placementChanged = nextStall !== booking.stall || nextMechanic !== booking.mechanic;

  if (!statusChanging && !placementChanged) {
    return NextResponse.json({ error: "Tidak ada perubahan status, stall, atau mekanik." }, { status: 400 });
  }

  if (statusChanging) {
    if (rawStatus === "MENUNGGU_KONFIRMASI") {
      return NextResponse.json(
        { error: "Status Menunggu Konfirmasi hanya berlaku saat booking dibuat customer." },
        { status: 400 },
      );
    }
    if (!(ALLOWED[fromStatus] ?? []).includes(rawStatus)) {
      return NextResponse.json(
        {
          error: `Transisi status ${BOOKING_STATUS_LABEL[fromStatus] ?? fromStatus} -> ${BOOKING_STATUS_LABEL[rawStatus] ?? rawStatus} tidak diizinkan.`,
        },
        { status: 400 },
      );
    }
  }

  if (statusChanging && rawStatus === "TERKONFIRMASI") {
    const rangeStart = new Date(booking.scheduledDate);
    rangeStart.setHours(0, 0, 0, 0);
    const rangeEnd = new Date(rangeStart);
    rangeEnd.setDate(rangeEnd.getDate() + 1);
    const used = await prisma.booking.count({
      where: {
        serviceTypeId: booking.serviceTypeId,
        scheduledDate: { gte: rangeStart, lt: rangeEnd },
        scheduledTime: booking.scheduledTime,
        status: { in: ["TERKONFIRMASI", "SEDANG_DIKERJAKAN"] },
      },
    });
    const serviceType = await prisma.serviceType.findUnique({
      where: { id: booking.serviceTypeId },
      select: { slotCapacity: true, name: true },
    });
    if (serviceType && used >= serviceType.slotCapacity) {
      return NextResponse.json(
        {
          error: `Slot ${serviceType.name} pada ${booking.scheduledTime} sudah penuh (${used}/${serviceType.slotCapacity}). Tidak bisa mengonfirmasi booking ini.`,
        },
        { status: 409 },
      );
    }
  }

  const toStatus: BookingStatus = statusChanging ? (rawStatus as BookingStatus) : fromStatus;
  const placementSummary = `Stall: ${nextStall ?? "belum ditentukan"}; Mekanik: ${nextMechanic ?? "belum ditentukan"}`;

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.booking.update({
        where: { id: booking.id },
        data: {
          ...(statusChanging
            ? {
                status: toStatus,
                ...(toStatus === "DIBATALKAN" ? { cancelledBy: "ADMIN" } : {}),
              }
            : {}),
          stall: nextStall,
          mechanic: nextMechanic,
          adminNote: note || booking.adminNote,
        },
      });

      let logNote: string;
      if (statusChanging && placementChanged) {
        logNote = `${note || `Status diubah oleh admin menjadi ${BOOKING_STATUS_LABEL[rawStatus] ?? rawStatus}.`} Penempatan diperbarui (${placementSummary}).`;
      } else if (statusChanging) {
        logNote = note || `Status diubah oleh admin menjadi ${BOOKING_STATUS_LABEL[rawStatus] ?? rawStatus}.`;
      } else {
        logNote = note || `Penempatan antrean diperbarui (${placementSummary}).`;
      }

      await tx.bookingLog.create({
        data: {
          bookingId: booking.id,
          actorId: user.id,
          fromStatus: statusChanging ? fromStatus : null,
          toStatus,
          note: logNote,
        },
      });

      if (statusChanging) {
        const messageBase = `Booking ${booking.bookingCode} (${booking.vehicle.model} ${booking.vehicle.plateNumber})`;
        await tx.notification.create({
          data: {
            userId: booking.userId,
            bookingId: booking.id,
            type: NOTIF_TYPE[rawStatus] ?? "BOOKING_STATUS_UPDATED",
            title: `Status booking: ${BOOKING_STATUS_LABEL[rawStatus] ?? rawStatus}`,
            message:
              rawStatus === "DIBATALKAN"
                ? `${messageBase} dibatalkan oleh admin.`
                : `${messageBase} kini berstatus ${BOOKING_STATUS_LABEL[rawStatus] ?? rawStatus}.`,
          },
        });
      }

      return b;
    });

    return NextResponse.json({ booking: updated });
  } catch (err) {
    console.error("Update booking status error", err);
    return NextResponse.json({ error: "Gagal mengubah status booking." }, { status: 500 });
  }
}
