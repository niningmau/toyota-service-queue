import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/api-auth";

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireApiRole("CUSTOMER");
  if (response) return response;
  const { id } = await ctx.params;

  const booking = await prisma.booking.findFirst({
    where: { id, userId: user.id },
    include: { vehicle: { select: { model: true, plateNumber: true } } },
  });
  if (!booking) return NextResponse.json({ error: "Booking tidak ditemukan." }, { status: 404 });

  if (booking.status === "DIBATALKAN") {
    return NextResponse.json({ error: "Booking ini sudah dibatalkan." }, { status: 400 });
  }
  if (booking.status === "SELESAI") {
    return NextResponse.json({ error: "Booking yang sudah selesai tidak dapat dibatalkan." }, { status: 400 });
  }
  if (booking.status === "SEDANG_DIKERJAKAN") {
    return NextResponse.json({ error: "Booking yang sedang dikerjakan tidak dapat dibatalkan." }, { status: 400 });
  }
  if (!(booking.status === "MENUNGGU_KONFIRMASI" || booking.status === "TERKONFIRMASI")) {
    return NextResponse.json({ error: "Status booking tidak memungkinkan pembatalan." }, { status: 400 });
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.booking.update({
        where: { id: booking.id },
        data: { status: "DIBATALKAN", cancelledBy: "CUSTOMER" },
      });

      await tx.bookingLog.create({
        data: {
          bookingId: booking.id,
          actorId: user.id,
          fromStatus: booking.status,
          toStatus: "DIBATALKAN",
          note: "Customer membatalkan booking.",
        },
      });

      await tx.notification.create({
        data: {
          userId: user.id,
          bookingId: booking.id,
          type: "BOOKING_CANCELLED",
          title: "Booking dibatalkan",
          message: `Booking ${booking.bookingCode} untuk ${booking.vehicle.model} (${booking.vehicle.plateNumber}) dibatalkan.`,
        },
      });

      return b;
    });

    return NextResponse.json({ booking: updated });
  } catch (err) {
    console.error("Cancel booking error", err);
    return NextResponse.json({ error: "Gagal membatalkan booking." }, { status: 500 });
  }
}