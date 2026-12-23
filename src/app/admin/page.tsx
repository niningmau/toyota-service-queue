import Link from "next/link";
import DashboardShell from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  BOOKING_STATUS_LABEL,
  DEMO_SLOTS,
  MECHANIC_OPTIONS,
  STALL_OPTIONS,
} from "@/lib/constants";

const STATUS_KEYS = [
  "MENUNGGU_KONFIRMASI",
  "TERKONFIRMASI",
  "SEDANG_DIKERJAKAN",
  "SELESAI",
  "DIBATALKAN",
] as const;

type RecentBooking = {
  id: string;
  bookingCode: string;
  status: string;
  scheduledDate: Date;
  scheduledTime: string;
  stall: string | null;
  mechanic: string | null;
  user: { name: string };
  vehicle: { plateNumber: string; model: string };
  serviceType: { name: string };
};

const STATUS_BADGE: Record<string, string> = {
  MENUNGGU_KONFIRMASI: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  TERKONFIRMASI: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  SEDANG_DIKERJAKAN: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  SELESAI: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  DIBATALKAN: "border-white/10 bg-white/5 text-zinc-400",
};

const STATUS_DOT: Record<string, string> = {
  MENUNGGU_KONFIRMASI: "bg-amber-400",
  TERKONFIRMASI: "bg-sky-400",
  SEDANG_DIKERJAKAN: "bg-violet-400",
  SELESAI: "bg-emerald-400",
  DIBATALKAN: "bg-zinc-500",
};

const QUICK_LINKS = [
  {
    href: "/admin/bookings",
    title: "Kelola Antrean Servis",
    description: "Filter antrean, tambah antrean walk-in, ubah status, stall & mekanik.",
  },
  {
    href: "/admin/services",
    title: "Jenis Servis & Slot",
    description: "Atur paket servis, durasi, harga, dan kapasitas slot per jam.",
  },
  {
    href: "/admin/reports",
    title: "Laporan & Export CSV",
    description: "Lihat rekap booking berdasarkan rentang tanggal lalu unduh CSV.",
  },
];

export default async function AdminDashboardPage() {
  const user = await requireRole("ADMIN");

  let stats = { customers: 0, bookings: 0, activeServices: 0, statusCounts: {} as Record<string, number> };
  let recent: RecentBooking[] = [];
  try {
    const [customers, bookings, activeServices, grouped, recentRows] = await Promise.all([
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.booking.count(),
      prisma.serviceType.count({ where: { isActive: true } }),
      prisma.booking.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.booking.findMany({
        include: {
          user: { select: { name: true } },
          vehicle: { select: { plateNumber: true, model: true } },
          serviceType: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
    ]);
    const statusCounts: Record<string, number> = {};
    STATUS_KEYS.forEach((s) => {
      statusCounts[s] = 0;
    });
    grouped.forEach((g) => {
      statusCounts[g.status] = g._count._all;
    });
    stats = { customers, bookings, activeServices, statusCounts };
    recent = recentRows;
  } catch {
    // DB may not be migrated/seeded yet; show placeholders.
  }

  const waiting = stats.statusCounts.MENUNGGU_KONFIRMASI ?? 0;

  const nav = [
    { href: "/admin", label: "Ringkasan", active: true },
    { href: "/admin/bookings", label: "Antrean Servis", note: waiting > 0 ? `${waiting} baru` : undefined },
    { href: "/admin/services", label: "Jenis Servis & Slot" },
    { href: "/admin/reports", label: "Laporan / CSV" },
  ];

  return (
    <DashboardShell
      title="Dashboard Admin"
      subtitle="Pantau operasional bengkel, konfirmasi antrean servis, dan kelola kapasitas servis dari data terbaru."
      user={user}
      nav={nav}
    >
      <section className="relative grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <div
          className="pointer-events-none absolute -top-10 right-0 -z-10 h-48 w-72 rounded-full bg-[#EB0A1E]/10 blur-3xl"
          aria-hidden="true"
        />
        <StatCard
          label="Total Booking"
          value={stats.bookings}
          hint="Seluruh booking customer"
          accent
          live={stats.bookings > 0}
        />
        <StatCard label="Total Customer" value={stats.customers} hint="Akun customer terdaftar" />
        <StatCard label="Jenis Servis Aktif" value={stats.activeServices} hint="Tersedia untuk booking" live={stats.activeServices > 0} />
        <StatCard
          label="Menunggu Konfirmasi"
          value={waiting}
          hint="Perlu tindakan admin"
          live={waiting > 0}
          pulse={waiting > 0}
        />
      </section>

      <section className="hairline sheen relative rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-white sm:text-lg">
              <span className="live-dot live-dot-soft" aria-hidden="true" />
              Ringkasan per Status
            </h2>
            <p className="mt-1 text-sm text-zinc-400">Distribusi booking berdasarkan status saat ini.</p>
          </div>
          <Link
            href="/admin/bookings"
            className="inline-flex w-fit items-center justify-center rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:-translate-y-0.5 hover:border-[#EB0A1E]/60 hover:bg-[#EB0A1E]/10 hover:text-white"
          >
            Kelola antrean
          </Link>
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {STATUS_KEYS.map((s) => {
            const count = stats.statusCounts[s] ?? 0;
            const isActive = s === "SEDANG_DIKERJAKAN" && count > 0;
            return (
              <div
                key={s}
                className="tile-lift rounded-xl border border-white/10 bg-[#0B0D10]/60 p-4 hover:border-white/20"
              >
                <p className="flex items-center gap-2 text-xs text-zinc-400">
                  {isActive ? (
                    <span className="live-dot scale-90" aria-hidden="true" />
                  ) : (
                    <span className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[s]}`} />
                  )}
                  <span className="truncate">{BOOKING_STATUS_LABEL[s]}</span>
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-white tabular-nums">
                  {count}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-5 sm:gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,0.55fr)]">
        <div className="rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-white sm:text-lg">Antrean Terbaru</h2>
            <Link href="/admin/bookings" className="text-xs font-medium text-[#EB0A1E] transition hover:text-red-400">
              Lihat semua
            </Link>
          </div>
          {recent.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-white/15 bg-[#0B0D10]/60 p-4 text-sm text-zinc-400">
              Belum ada booking. (Pastikan migrasi &amp; seed sudah dijalankan.)
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {recent.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-white/10 bg-[#0B0D10]/50 p-4 transition hover:border-white/20"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{b.bookingCode}</p>
                      <p className="mt-1 text-sm text-zinc-300">
                        {b.user.name} · {b.vehicle.model}{" "}
                        <span className="font-medium text-white">{b.vehicle.plateNumber}</span>
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {b.serviceType.name} · {b.scheduledTime} WIB ·{" "}
                        {b.scheduledDate.toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                      {(b.stall || b.mechanic) && (
                        <p className="mt-1.5 text-xs text-zinc-400">
                          {b.stall && (
                            <span className="mr-1.5 inline-flex rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-medium text-zinc-200">
                              {b.stall}
                            </span>
                          )}
                          {b.mechanic && (
                            <span className="inline-flex rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-medium text-zinc-200">
                              Mekanik: {b.mechanic}
                            </span>
                          )}
                        </p>
                      )}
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
            <h2 className="text-base font-semibold text-white sm:text-lg">Kapasitas Bengkel</h2>
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <MiniStat value={STALL_OPTIONS.length} label="Stall" />
              <MiniStat value={MECHANIC_OPTIONS.length} label="Mekanik" />
              <MiniStat value={DEMO_SLOTS.length} label="Slot / hari" />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-zinc-500">
              Penempatan stall dan mekanik dapat diatur dari halaman Antrean Servis.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
            <h2 className="text-base font-semibold text-white sm:text-lg">Aksi Cepat</h2>
            <div className="mt-4 space-y-2.5">
              {QUICK_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group block rounded-xl border border-white/10 bg-[#0B0D10]/50 p-3.5 transition hover:border-[#EB0A1E]/50 hover:bg-[#0B0D10]"
                >
                  <p className="flex items-center justify-between gap-2 text-sm font-medium text-zinc-100 group-hover:text-white">
                    {item.title}
                    <span className="text-[#EB0A1E] transition group-hover:translate-x-0.5">→</span>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500">{item.description}</p>
                </Link>
              ))}
            </div>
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
  live = false,
  pulse = false,
}: {
  label: string;
  value: number;
  hint: string;
  accent?: boolean;
  live?: boolean;
  pulse?: boolean;
}) {
  return (
    <div
      className={`kpi-card hairline group rounded-2xl border p-4 shadow-xl shadow-black/20 sm:p-5 ${
        accent
          ? "kpi-card-accent sheen border-[#EB0A1E]/40 bg-gradient-to-br from-[#EB0A1E]/15 via-[#14171D] to-[#14171D]"
          : "border-white/10 bg-[#14171D]"
      }`}
    >
      <div className="relative flex items-center justify-between gap-2">
        <p className="text-sm text-zinc-400">{label}</p>
        {live && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
              pulse
                ? "border-[#EB0A1E]/40 bg-[#EB0A1E]/10 text-red-200"
                : "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
            }`}
          >
            <span className={pulse ? "live-dot scale-75" : "live-dot live-dot-soft scale-75"} aria-hidden="true" />
            {pulse ? "Perlu aksi" : "Live"}
          </span>
        )}
      </div>
      <p className="relative mt-2 text-3xl font-bold tracking-tight text-white tabular-nums">
        {value.toLocaleString("id-ID")}
      </p>
      <p className="relative mt-2 text-xs text-zinc-500">{hint}</p>
      <div
        className={`relative mt-4 h-0.5 w-full overflow-hidden rounded-full ${
          accent ? "bg-white/10" : "bg-white/5"
        }`}
        aria-hidden="true"
      >
        <span
          className={`block h-full rounded-full bg-gradient-to-r from-[#EB0A1E] to-[#EB0A1E]/20 transition-all duration-500 group-hover:w-full ${
            accent ? "w-3/4" : live ? "w-1/2" : "w-1/4"
          }`}
        />
      </div>
    </div>
  );
}

function MiniStat({ value, label }: { value: number; label: string }) {
  return (
    <div className="tile-lift rounded-xl border border-white/10 bg-[#0B0D10]/60 p-3 text-center hover:border-[#EB0A1E]/30">
      <p className="text-xl font-bold tracking-tight text-white tabular-nums">{value}</p>
      <p className="mt-0.5 text-[11px] text-zinc-400">{label}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
        STATUS_BADGE[status] ?? "border-white/10 bg-white/5 text-zinc-300"
      }`}
    >
      {BOOKING_STATUS_LABEL[status] ?? status}
    </span>
  );
}
