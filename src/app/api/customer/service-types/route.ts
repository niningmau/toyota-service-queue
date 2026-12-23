import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/api-auth";

export async function GET() {
  const { response } = await requireApiRole("CUSTOMER");
  if (response) return response;

  const serviceTypes = await prisma.serviceType.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      durationMinutes: true,
      price: true,
      slotCapacity: true,
      isActive: true,
    },
  });

  return NextResponse.json({ serviceTypes });
}
