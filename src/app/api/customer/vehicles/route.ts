import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/api-auth";

function parseYear(value: unknown) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1980 || n > 2100) return NaN;
  return n;
}

export async function GET() {
  const { user, response } = await requireApiRole("CUSTOMER");
  if (response) return response;

  const vehicles = await prisma.vehicle.findMany({
    where: { userId: user.id },
    orderBy: [{ createdAt: "desc" }],
  });
  return NextResponse.json({ vehicles });
}

export async function POST(request: Request) {
  const { user, response } = await requireApiRole("CUSTOMER");
  if (response) return response;

  const body = await request.json().catch(() => ({}));
  const plateNumber = String(body?.plateNumber ?? "").trim().toUpperCase();
  const model = String(body?.model ?? "").trim();
  const color = String(body?.color ?? "").trim();
  const year = parseYear(body?.year);

  if (!plateNumber || !model) {
    return NextResponse.json({ error: "Plat nomor dan model kendaraan wajib diisi." }, { status: 400 });
  }
  if (plateNumber.length < 4 || plateNumber.length > 20) {
    return NextResponse.json({ error: "Plat nomor tidak valid." }, { status: 400 });
  }
  if (Number.isNaN(year)) {
    return NextResponse.json({ error: "Tahun kendaraan tidak valid." }, { status: 400 });
  }

  try {
    const vehicle = await prisma.vehicle.create({
      data: {
        userId: user.id,
        plateNumber,
        model,
        color: color || null,
        year,
        brand: "Toyota",
      },
    });
    return NextResponse.json({ vehicle }, { status: 201 });
  } catch (err: any) {
    if (err?.code === "P2002") {
      return NextResponse.json({ error: "Plat nomor ini sudah terdaftar di akun Anda." }, { status: 409 });
    }
    console.error("Create vehicle error", err);
    return NextResponse.json({ error: "Gagal menambah kendaraan." }, { status: 500 });
  }
}
