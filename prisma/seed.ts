import { PrismaClient, Role, BookingStatus, NotificationType } from "@prisma/client";

const prisma = new PrismaClient();

function atTime(date: Date, hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(date);
  d.setHours(h, m, 0, 0);
  return d;
}

function daysFromNow(days: number) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}

async function main() {
  // Clean in dependency order for repeatable local seeding
  await prisma.notification.deleteMany();
  await prisma.bookingLog.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.serviceType.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: {
      name: "Admin Bengkel Toyota",
      email: "admin@toyota.test",
      phone: "081200000001",
      password: "admin123", // demo only
      role: Role.ADMIN,
    },
  });

  const budi = await prisma.user.create({
    data: {
      name: "Budi Santoso",
      email: "budi@customer.test",
      phone: "081200000002",
      password: "customer123", // demo only
      role: Role.CUSTOMER,
    },
  });

  const sari = await prisma.user.create({
    data: {
      name: "Sari Dewi",
      email: "sari@customer.test",
      phone: "081200000003",
      password: "customer123", // demo only
      role: Role.CUSTOMER,
    },
  });

  const [avanza, innova, yaris, fortuner] = await Promise.all([
    prisma.vehicle.create({
      data: { userId: budi.id, plateNumber: "B 1234 TOY", brand: "Toyota", model: "Avanza", year: 2021, color: "Silver" },
    }),
    prisma.vehicle.create({
      data: { userId: budi.id, plateNumber: "B 5678 TOY", brand: "Toyota", model: "Kijang Innova", year: 2019, color: "Hitam" },
    }),
    prisma.vehicle.create({
      data: { userId: sari.id, plateNumber: "D 4321 SRI", brand: "Toyota", model: "Yaris", year: 2022, color: "Merah" },
    }),
    prisma.vehicle.create({
      data: { userId: sari.id, plateNumber: "D 8765 SRI", brand: "Toyota", model: "Fortuner", year: 2023, color: "Putih" },
    }),
  ]);

  const [servisBerkala, gantiOli, cekRem, spooring, acService] = await Promise.all([
    prisma.serviceType.create({
      data: { name: "Servis Berkala 10.000 km", description: "Pemeriksaan umum dan penggantian oli sesuai paket.", durationMinutes: 90, price: 450000, slotCapacity: 2 },
    }),
    prisma.serviceType.create({
      data: { name: "Ganti Oli", description: "Penggantian oli mesin dan filter oli.", durationMinutes: 45, price: 250000, slotCapacity: 3 },
    }),
    prisma.serviceType.create({
      data: { name: "Pemeriksaan & Perbaikan Rem", description: "Pengecekan kampas, cakram, dan minyak rem.", durationMinutes: 60, price: 350000, slotCapacity: 2 },
    }),
    prisma.serviceType.create({
      data: { name: "Spooring & Balancing", description: "Penyetelan sudut roda dan balancing ban.", durationMinutes: 60, price: 300000, slotCapacity: 2 },
    }),
    prisma.serviceType.create({
      data: { name: "Servis AC", description: "Pemeriksaan dan pembersihan sistem AC.", durationMinutes: 75, price: 400000, slotCapacity: 1 },
    }),
  ]);

  const today = daysFromNow(0);
  const tomorrow = daysFromNow(1);
  const dayAfter = daysFromNow(2);
  const yesterday = daysFromNow(-1);

  // Booking 1: MENUNGGU_KONFIRMASI
  const b1 = await prisma.booking.create({
    data: {
      bookingCode: "TSQ-2026-0001",
      userId: budi.id,
      vehicleId: avanza.id,
      serviceTypeId: servisBerkala.id,
      scheduledDate: atTime(tomorrow, "09:00"),
      scheduledTime: "09:00",
      status: BookingStatus.MENUNGGU_KONFIRMASI,
      complaint: "Ada bunyi halus saat akselerasi.",
    },
  });
  await prisma.bookingLog.create({
    data: { bookingId: b1.id, actorId: budi.id, fromStatus: null, toStatus: BookingStatus.MENUNGGU_KONFIRMASI, note: "Booking dibuat oleh customer." },
  });
  await prisma.notification.create({
    data: { userId: budi.id, bookingId: b1.id, type: NotificationType.BOOKING_CREATED, title: "Booking dibuat", message: `Booking ${b1.bookingCode} menunggu konfirmasi admin.` },
  });

  // Booking 2: TERKONFIRMASI
  const b2 = await prisma.booking.create({
    data: {
      bookingCode: "TSQ-2026-0002",
      userId: sari.id,
      vehicleId: yaris.id,
      serviceTypeId: gantiOli.id,
      scheduledDate: atTime(tomorrow, "10:00"),
      scheduledTime: "10:00",
      status: BookingStatus.TERKONFIRMASI,
      complaint: "Ganti oli rutin.",
      adminNote: "Slot dikonfirmasi, silakan datang 10 menit lebih awal.",
      stall: "Stall 1",
      mechanic: "Andi Pratama",
    },
  });
  await prisma.bookingLog.createMany({
    data: [
      { bookingId: b2.id, actorId: sari.id, fromStatus: null, toStatus: BookingStatus.MENUNGGU_KONFIRMASI, note: "Booking dibuat oleh customer." },
      { bookingId: b2.id, actorId: admin.id, fromStatus: BookingStatus.MENUNGGU_KONFIRMASI, toStatus: BookingStatus.TERKONFIRMASI, note: "Dikonfirmasi oleh admin." },
    ],
  });
  await prisma.notification.createMany({
    data: [
      { userId: sari.id, bookingId: b2.id, type: NotificationType.BOOKING_CREATED, title: "Booking dibuat", message: `Booking ${b2.bookingCode} menunggu konfirmasi admin.` },
      { userId: sari.id, bookingId: b2.id, type: NotificationType.BOOKING_CONFIRMED, title: "Booking dikonfirmasi", message: `Booking ${b2.bookingCode} telah dikonfirmasi untuk ${b2.scheduledTime}.` },
    ],
  });

  // Booking 3: SEDANG_DIKERJAKAN
  const b3 = await prisma.booking.create({
    data: {
      bookingCode: "TSQ-2026-0003",
      userId: budi.id,
      vehicleId: innova.id,
      serviceTypeId: cekRem.id,
      scheduledDate: atTime(today, "13:00"),
      scheduledTime: "13:00",
      status: BookingStatus.SEDANG_DIKERJAKAN,
      complaint: "Rem terasa bergetar.",
      adminNote: "Pemeriksaan kampas rem depan.",
      stall: "Stall 2",
      mechanic: "Citra Lestari",
    },
  });
  await prisma.bookingLog.createMany({
    data: [
      { bookingId: b3.id, actorId: budi.id, fromStatus: null, toStatus: BookingStatus.MENUNGGU_KONFIRMASI, note: "Booking dibuat oleh customer." },
      { bookingId: b3.id, actorId: admin.id, fromStatus: BookingStatus.MENUNGGU_KONFIRMASI, toStatus: BookingStatus.TERKONFIRMASI, note: "Dikonfirmasi oleh admin." },
      { bookingId: b3.id, actorId: admin.id, fromStatus: BookingStatus.TERKONFIRMASI, toStatus: BookingStatus.SEDANG_DIKERJAKAN, note: "Kendaraan masuk bengkel." },
    ],
  });
  await prisma.notification.createMany({
    data: [
      { userId: budi.id, bookingId: b3.id, type: NotificationType.BOOKING_CREATED, title: "Booking dibuat", message: `Booking ${b3.bookingCode} menunggu konfirmasi admin.` },
      { userId: budi.id, bookingId: b3.id, type: NotificationType.BOOKING_CONFIRMED, title: "Booking dikonfirmasi", message: `Booking ${b3.bookingCode} telah dikonfirmasi.` },
      { userId: budi.id, bookingId: b3.id, type: NotificationType.BOOKING_IN_PROGRESS, title: "Servis sedang dikerjakan", message: `Booking ${b3.bookingCode} sedang dikerjakan.` },
    ],
  });

  // Booking 4: SELESAI
  const b4 = await prisma.booking.create({
    data: {
      bookingCode: "TSQ-2026-0004",
      userId: sari.id,
      vehicleId: fortuner.id,
      serviceTypeId: spooring.id,
      scheduledDate: atTime(yesterday, "09:00"),
      scheduledTime: "09:00",
      status: BookingStatus.SELESAI,
      complaint: "Setir agak miring.",
      adminNote: "Spooring balancing selesai.",
      stall: "Stall 3",
      mechanic: "Budi Hartono",
    },
  });
  await prisma.bookingLog.createMany({
    data: [
      { bookingId: b4.id, actorId: sari.id, fromStatus: null, toStatus: BookingStatus.MENUNGGU_KONFIRMASI, note: "Booking dibuat oleh customer." },
      { bookingId: b4.id, actorId: admin.id, fromStatus: BookingStatus.MENUNGGU_KONFIRMASI, toStatus: BookingStatus.TERKONFIRMASI, note: "Dikonfirmasi oleh admin." },
      { bookingId: b4.id, actorId: admin.id, fromStatus: BookingStatus.TERKONFIRMASI, toStatus: BookingStatus.SEDANG_DIKERJAKAN, note: "Pengerjaan dimulai." },
      { bookingId: b4.id, actorId: admin.id, fromStatus: BookingStatus.SEDANG_DIKERJAKAN, toStatus: BookingStatus.SELESAI, note: "Servis selesai, kendaraan siap diambil." },
    ],
  });
  await prisma.notification.createMany({
    data: [
      { userId: sari.id, bookingId: b4.id, type: NotificationType.BOOKING_CREATED, title: "Booking dibuat", message: `Booking ${b4.bookingCode} menunggu konfirmasi admin.` },
      { userId: sari.id, bookingId: b4.id, type: NotificationType.BOOKING_COMPLETED, title: "Servis selesai", message: `Booking ${b4.bookingCode} telah selesai.` },
    ],
  });

  // Booking 5: DIBATALKAN
  const b5 = await prisma.booking.create({
    data: {
      bookingCode: "TSQ-2026-0005",
      userId: budi.id,
      vehicleId: avanza.id,
      serviceTypeId: acService.id,
      scheduledDate: atTime(dayAfter, "11:00"),
      scheduledTime: "11:00",
      status: BookingStatus.DIBATALKAN,
      complaint: "AC kurang dingin.",
      cancelledBy: "CUSTOMER",
      adminNote: "Dibatalkan oleh customer sebelum diproses.",
    },
  });
  await prisma.bookingLog.createMany({
    data: [
      { bookingId: b5.id, actorId: budi.id, fromStatus: null, toStatus: BookingStatus.MENUNGGU_KONFIRMASI, note: "Booking dibuat oleh customer." },
      { bookingId: b5.id, actorId: budi.id, fromStatus: BookingStatus.MENUNGGU_KONFIRMASI, toStatus: BookingStatus.DIBATALKAN, note: "Customer membatalkan booking." },
    ],
  });
  await prisma.notification.createMany({
    data: [
      { userId: budi.id, bookingId: b5.id, type: NotificationType.BOOKING_CREATED, title: "Booking dibuat", message: `Booking ${b5.bookingCode} menunggu konfirmasi admin.` },
      { userId: budi.id, bookingId: b5.id, type: NotificationType.BOOKING_CANCELLED, title: "Booking dibatalkan", message: `Booking ${b5.bookingCode} dibatalkan.` },
    ],
  });

  console.log("Seed selesai:");
  console.log({ admin: admin.email, customers: [budi.email, sari.email], bookings: [b1.bookingCode, b2.bookingCode, b3.bookingCode, b4.bookingCode, b5.bookingCode] });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
