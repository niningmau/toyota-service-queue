import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/api-auth";

function parseYear(value: unknown) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1980 || n > 2100) return NaN;
  return n;
}

async function getOwnedVehicle(userId: string, id: string) {
  return prisma.vehicle.findFirst({ where: { id, userId } });
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireApiRole("CUSTOMER");
  if (response) return response;
  const { id } = await ctx.params;

  const existing = await getOwnedVehicle(user.id, id);
  if (!existing) return NextResponse.json({ error: "Kendaraan tidak ditemukan." }, { status: 404 });

  const body = await request.json().catch(() => ({}));
  const plateNumber = String(body?.plateNumber ?? "").trim().toUpperCase();
  const model = String(body?.model ?? "").trim();
  const color = String(body?.color ?? "").trim();
  const year = parseYear(body?.year);

  if (!plateNumber || !model) {
    return NextResponse.json({ error: "Plat nomor dan model kendaraan wajib diisi." }, { status: 400 });
  }
  if (Number.isNaN(year)) {
    return NextResponse.json({ error: "Tahun kendaraan tidak valid." }, { status: 400 });
  }

  try {
    const vehicle = await prisma.vehicle.update({
      where: { id: existing.id }, // already ownership-checked
      data: {
        plateNumber,
        model,
        color: color || null,
        year,
        brand: "Toyota",
      },
    });
    return NextResponse.json({ vehicle });
  } catch (err: any) {
    if (err?.code === "P2002") {
      return NextResponse.json({ error: "Plat nomor ini sudah terdaftar di akun Anda." }, { status: 409 });
    }
    console.error("Update vehicle error", err);
    return NextResponse.json({ error: "Gagal memperbarui kendaraan." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireApiRole("CUSTOMER");
  if (response) return response;
  const { id } = await ctx.params;

  const existing = await getOwnedVehicle(user.id, id);
  if (!existing) return NextResponse.json({ error: "Kendaraan tidak ditemukan." }, { status: 404 });

  const bookingCount = await prisma.booking.count({ where: { vehicleId: existing.id } });
  if (bookingCount > 0) {
    return NextResponse.json(
      { error: "Kendaraan tidak bisa dihapus karena sudah memiliki riwayat booking." },
      { status: 409 },
    );
  }

  await prisma.vehicle.delete({ where: { id: existing.id } });
  return NextResponse.json({ ok: true });
}