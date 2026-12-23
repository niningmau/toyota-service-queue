import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/api-auth";

function parseNumber(value: unknown) {
  if (value === "" || value === null || value === undefined) return NaN;
  return Number(value);
}

function validate(body: any) {
  const name = String(body?.name ?? "").trim();
  const description = String(body?.description ?? "").trim();
  const durationMinutes = parseNumber(body?.durationMinutes);
  const price = parseNumber(body?.price);
  const slotCapacity = parseNumber(body?.slotCapacity);

  if (!name) return { error: "Nama servis wajib diisi." } as const;
  if (name.length > 80) return { error: "Nama servis maksimal 80 karakter." } as const;
  if (!Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 480) {
    return { error: "Durasi harus antara 15 sampai 480 menit." } as const;
  }
  if (!Number.isInteger(price) || price < 0) return { error: "Harga harus berupa angka bulat non-negatif." } as const;
  if (!Number.isInteger(slotCapacity) || slotCapacity < 1 || slotCapacity > 20) {
    return { error: "Slot capacity harus antara 1 sampai 20." } as const;
  }

  return {
    value: {
      name,
      description: description || null,
      durationMinutes,
      price,
      slotCapacity,
    },
  } as const;
}

export async function GET() {
  const { response } = await requireApiRole("ADMIN");
  if (response) return response;

  const services = await prisma.serviceType.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    include: { _count: { select: { bookings: true } } },
  });
  return NextResponse.json({ services });
}

export async function POST(request: Request) {
  const { response } = await requireApiRole("ADMIN");
  if (response) return response;

  const body = await request.json().catch(() => ({}));
  const parsed = validate(body);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const service = await prisma.serviceType.create({
      data: {
        ...parsed.value,
        isActive: body?.isActive === false ? false : true,
      },
    });
    return NextResponse.json({ service }, { status: 201 });
  } catch (err: any) {
    if (err?.code === "P2002") {
      return NextResponse.json({ error: "Nama servis sudah digunakan." }, { status: 409 });
    }
    console.error("Create service error", err);
    return NextResponse.json({ error: "Gagal menambah jenis servis." }, { status: 500 });
  }
}
