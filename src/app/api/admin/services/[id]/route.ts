import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/api-auth";

function parseNumber(value: unknown) {
  if (value === "" || value === null || value === undefined) return NaN;
  return Number(value);
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { response } = await requireApiRole("ADMIN");
  if (response) return response;
  const { id } = await ctx.params;

  const existing = await prisma.serviceType.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Jenis servis tidak ditemukan." }, { status: 404 });

  const body = await request.json().catch(() => ({}));
  const name = String(body?.name ?? "").trim();
  const description = String(body?.description ?? "").trim();
  const durationMinutes = parseNumber(body?.durationMinutes);
  const price = parseNumber(body?.price);
  const slotCapacity = parseNumber(body?.slotCapacity);

  if (!name) return NextResponse.json({ error: "Nama servis wajib diisi." }, { status: 400 });
  if (name.length > 80) return NextResponse.json({ error: "Nama servis maksimal 80 karakter." }, { status: 400 });
  if (!Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 480) {
    return NextResponse.json({ error: "Durasi harus antara 15 sampai 480 menit." }, { status: 400 });
  }
  if (!Number.isInteger(price) || price < 0) return NextResponse.json({ error: "Harga harus berupa angka bulat non-negatif." }, { status: 400 });
  if (!Number.isInteger(slotCapacity) || slotCapacity < 1 || slotCapacity > 20) {
    return NextResponse.json({ error: "Slot capacity harus antara 1 sampai 20." }, { status: 400 });
  }

  const isActive = typeof body?.isActive === "boolean" ? body.isActive : existing.isActive;

  try {
    const service = await prisma.serviceType.update({
      where: { id },
      data: {
        name,
        description: description || null,
        durationMinutes,
        price,
        slotCapacity,
        isActive,
      },
    });
    return NextResponse.json({ service });
  } catch (err: any) {
    if (err?.code === "P2002") return NextResponse.json({ error: "Nama servis sudah digunakan." }, { status: 409 });
    console.error("Update service error", err);
    return NextResponse.json({ error: "Gagal memperbarui jenis servis." }, { status: 500 });
  }
}