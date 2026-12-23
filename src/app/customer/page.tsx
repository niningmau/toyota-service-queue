import Link from "next/link";
import DashboardShell from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BOOKING_STATUS_LABEL } from "@/lib/constants";

const STATUS_BADGE: Record<string, string> = {
  MENUNGGU_KONFIRMASI: "bg-amber-500/10 text-amber-300 border-amber-500/30",
  TERKONFIRMASI: "bg-sky-500/10 text-sky-300 border-sky-500/30",
  SEDANG_DIKERJAKAN: "bg-violet-500/10 text-violet-300 border-violet-500/30",
  SELESAI: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
  DIBATALKAN: "bg-white/5 text-zinc-400 border-white/10",
};

const STATUS_FLOW = [
  { status: "MENUNGGU_KONFIRMASI", description: "Booking dibuat dan menunggu konfirmasi admin." },
  { status: "TERKONFIRMASI", description: "Slot dan jadwal servis sudah dikonfirmasi." },
  { status: "SEDANG_DIKERJAKAN", description: "Kendaraan sedang dikerjakan di stall servis." },
  { status: "SELESAI", description: "Servis selesai dan kendaraan siap diambil." },
];

export default async function CustomerDashboardPage() {
  const user = await requireRole("CUSTOMER");

  let stats = { vehicles: 0, total: 0, active: 0, unreadNotifications: 0 };
  let recent: Array<{
    id: string;
    bookingCode: string;
    status: string;
    scheduledTime: string;
    stall: string | null;
    serviceType: { name: string };
    vehicle: { model: string; plateNumber: string };
  }> = [];
  let notifications: Array<{
    id: string;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: Date;
  }> = [];

  try {
    const [vehicles, total, active, unreadNotifications, recentRows, notifRows] = await Promise.all([
      prisma.vehicle.count({ where: { userId: user.id } }),
      prisma.booking.count({ where: { userId: user.id } }),
      prisma.booking.count({
        where: {
          userId: user.id,
          status: { in: ["MENUNGGU_KONFIRMASI", "TERKONFIRMASI", "SEDANG_DIKERJAKAN"] },
        },
      }),
      prisma.notification.count({ where: { userId: user.id, isRead: false } }),
      prisma.booking.findMany({
        where: { userId: user.id },
        include: {
          serviceType: { select: { name: true } },
          vehicle: { select: { model: true, plateNumber: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
    ]);
    stats = { vehicles, total, active, unreadNotifications };
    recent = recentRows;
    notifications = notifRows;
  } catch {
    // DB may not be migrated/seeded yet; show placeholders.
  }

  const nav = [
    { href: "/customer", label: "Ringkasan", active: true },
    { href: "/customer/vehicles", label: "Kendaraan Saya" },
    { href: "/customer/bookings", label: "Booking Servis" },
    { href: "/customer/notifications", label: "Notifikasi", note: stats.unreadNotifications > 0 ? `${stats.unreadNotifications} baru` : undefined },
  ];

  return (
    <DashboardShell
      title="Dashboard Customer"
      subtitle="Kelola kendaraan, buat booking servis, dan pantau status servis Anda."
      user={user}
      nav={nav}
    >
      <section className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Kendaraan Saya" value={stats.vehicles} hint="Data kendaraan terdaftar" />
        <StatCard label="Total Booking" value={stats.total} hint="Riwayat booking Anda" />
        <StatCard label="Booking Aktif" value={stats.active} hint="Menunggu/terkonfirmasi/dikerjakan" accent />
        <StatCard label="Notifikasi Belum Dibaca" value={stats.unreadNotifications} hint="Update status booking" />
      </section>

      <section className="grid gap-5 sm:gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white sm:text-lg">Booking Terbaru</h2>
              <p className="mt-0.5 text-xs text-zinc-400">Pantau antrean dan jadwal servis terkini</p>
            </div>
            <Link
              href="/customer/bookings"
              className="shrink-0 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-[#EB0A1E]/60 hover:text-white"
            >
              Lihat Semua
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-white/15 bg-[#0B0D10]/60 p-4 text-sm text-zinc-400">
              Belum ada data booking untuk ditampilkan. (Jika DB belum di-seed, jalankan seed dulu.)
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {recent.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-white/10 bg-[#0B0D10]/50 p-4 transition hover:border-white/20"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{b.bookingCode}</p>
                      <p className="mt-1 text-sm text-zinc-300">{b.serviceType.name}</p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {b.vehicle.model} · {b.vehicle.plateNumber} · {b.scheduledTime} WIB
                        {b.stall ? ` · ${b.stall}` : ""}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5 sm:space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-white sm:text-lg">Notifikasi Terbaru</h2>
              <Link
                href="/customer/notifications"
                className="shrink-0 text-xs font-medium text-[#EB0A1E] transition hover:text-red-400"
              >
                Semua notif
              </Link>
            </div>
            {notifications.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-400">Belum ada notifikasi.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border px-3.5 py-3 ${
                      n.isRead
                        ? "border-white/10 bg-[#0B0D10]/50"
                        : "border-[#EB0A1E]/40 bg-[#EB0A1E]/10"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-white">{n.title}</p>
                      {!n.isRead && (
                        <span className="shrink-0 rounded-full border border-[#EB0A1E]/40 bg-[#EB0A1E]/15 px-2 py-0.5 text-[10px] font-semibold text-red-200">
                          BARU
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-5 text-zinc-400">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
            <h2 className="text-base font-semibold text-white sm:text-lg">Alur Status Servis</h2>
            <ol className="mt-4 space-y-3">
              {STATUS_FLOW.map((step, idx) => (
                <li key={step.status} className="flex gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#EB0A1E]/30 bg-[#EB0A1E]/10 text-[10px] font-bold text-[#EB0A1E]">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-100">{BOOKING_STATUS_LABEL[step.status]}</p>
                    <p className="text-xs leading-relaxed text-zinc-500">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-xs leading-relaxed text-zinc-500">
              Semua perubahan status dapat dipantau lewat timeline di menu Booking Servis dan notifikasi di atas.
            </p>
          </div>
        </div>
      </section>
    </DashboardShell>
  );
}

function StatCard({
  label,
  value,
  hint,
  accent = false,
}: {
  label: string;
  value: number;
  hint: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 shadow-xl shadow-black/20 sm:p-5 ${
        accent
          ? "border-[#EB0A1E]/40 bg-gradient-to-br from-[#EB0A1E]/15 via-[#14171D] to-[#14171D]"
          : "border-white/10 bg-[#14171D]"
      }`}
    >
      <p className="text-sm text-zinc-400">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-white">{value}</p>
      <p className="mt-2 text-xs text-zinc-500">{hint}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
        STATUS_BADGE[status] ?? "border-white/10 bg-white/5 text-zinc-400"
      }`}
    >
      {BOOKING_STATUS_LABEL[status] ?? status}
    </span>
  );
}
