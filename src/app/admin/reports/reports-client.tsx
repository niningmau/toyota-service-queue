"use client";

import { useEffect, useMemo, useState } from "react";
import { BOOKING_STATUS_LABEL } from "@/lib/constants";

type ReportBooking = {
  id: string;
  bookingCode: string;
  scheduledDate: string;
  scheduledTime: string;
  status: string;
  user: { name: string; email: string };
  vehicle: { plateNumber: string; model: string; brand: string };
  serviceType: { name: string; price: number };
};

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-white/10 bg-[#0B0D10] px-3 py-2 text-sm text-zinc-100 outline-none transition focus:border-[#EB0A1E] focus:ring-2 focus:ring-[#EB0A1E]/25";

function todayStr(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function fmtDate(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}
function rupiah(n: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
}

export default function AdminReportsClient() {
  const [bookings, setBookings] = useState<ReportBooking[]>([]);
  const [perStatus, setPerStatus] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: "", from: todayStr(-30), to: todayStr(30) });
  const [applied, setApplied] = useState(filters);
  const [error, setError] = useState<string | null>(null);

  async function load(next = applied) {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (next.status) params.set("status", next.status);
      if (next.from) params.set("from", next.from);
      if (next.to) params.set("to", next.to);
      const res = await fetch(`/api/admin/reports${params.size ? `?${params.toString()}` : ""}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal memuat laporan.");
      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
      const counts: Record<string, number> = {};
      (data.summary?.perStatus ?? []).forEach((p: { status: string; count: number }) => {
        counts[p.status] = p.count;
      });
      setPerStatus(counts);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memuat laporan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function apply(e: React.FormEvent) {
    e.preventDefault();
    setApplied(filters);
    void load(filters);
  }

  function exportCsv() {
    const params = new URLSearchParams();
    if (applied.status) params.set("status", applied.status);
    if (applied.from) params.set("from", applied.from);
    if (applied.to) params.set("to", applied.to);
    const url = `/api/admin/reports/export${params.size ? `?${params.toString()}` : ""}`;
    const a = document.createElement("a");
    a.href = url;
    a.download = "";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  const totalEstimate = useMemo(
    () => bookings.reduce((sum, b) => sum + (b.serviceType?.price ?? 0), 0),
    [bookings],
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <section className="rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h2 className="text-base font-semibold text-white sm:text-lg">Rekap Booking</h2>
            <p className="mt-1 text-sm text-zinc-400">
              Filter rentang tanggal jadwal dan status, lalu unduh laporan CSV.
            </p>
          </div>
          <form onSubmit={apply} className="grid w-full gap-3 sm:grid-cols-2 xl:w-auto xl:grid-cols-[repeat(3,minmax(0,150px))_auto]">
            <div>
              <label htmlFor="report-from" className="block text-xs font-medium text-zinc-400">
                Dari
              </label>
              <input
                id="report-from"
                type="date"
                value={filters.from}
                onChange={(e) => setFilters({ ...filters, from: e.target.value })}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label htmlFor="report-to" className="block text-xs font-medium text-zinc-400">
                Sampai
              </label>
              <input
                id="report-to"
                type="date"
                value={filters.to}
                onChange={(e) => setFilters({ ...filters, to: e.target.value })}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label htmlFor="report-status" className="block text-xs font-medium text-zinc-400">
                Status
              </label>
              <select
                id="report-status"
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className={`${FIELD_CLASS} [&_option]:bg-[#14171D] [&_option]:text-zinc-100`}
              >
                <option value="">Semua</option>
                {Object.keys(BOOKING_STATUS_LABEL).map((s) => (
                  <option key={s} value={s}>
                    {BOOKING_STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-1">
              <button
                type="submit"
                className="h-[38px] flex-1 rounded-lg bg-white px-4 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-200 xl:flex-none"
              >
                Terapkan
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="h-[38px] flex-1 rounded-lg bg-[#EB0A1E] px-4 text-sm font-semibold text-white shadow-lg shadow-[#EB0A1E]/20 transition hover:bg-[#C80818] xl:flex-none"
              >
                Export CSV
              </button>
            </div>
          </form>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-red-500/40 bg-red-950/50 px-3.5 py-2.5 text-sm text-red-200">
            {error}
          </div>
        )}

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Card label="Total Booking (filter)" value={String(bookings.length)} />
          <Card label="Estimasi Nilai Servis" value={rupiah(totalEstimate)} />
          {Object.entries(perStatus).slice(0, 2).map(([status, count]) => (
            <Card key={status} label={BOOKING_STATUS_LABEL[status] ?? status} value={String(count)} />
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white sm:text-lg">Data Booking (Laporan)</h2>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10 disabled:opacity-60"
          >
            Muat ulang
          </button>
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-zinc-500">Memuat laporan...</p>
        ) : bookings.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/15 bg-[#0B0D10]/50 p-5 text-sm text-zinc-400">
            Tidak ada booking pada filter ini.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[800px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wide text-zinc-500">
                  <th className="py-2.5 pr-3 font-medium">Kode</th>
                  <th className="py-2.5 pr-3 font-medium">Customer</th>
                  <th className="py-2.5 pr-3 font-medium">Kendaraan</th>
                  <th className="py-2.5 pr-3 font-medium">Servis</th>
                  <th className="py-2.5 pr-3 font-medium">Jadwal</th>
                  <th className="py-2.5 pr-3 font-medium">Status</th>
                  <th className="py-2.5 font-medium">Estimasi</th>
                </tr>
              </thead>
              <tbody>
                {bookings.slice(0, 100).map((b) => (
                  <tr key={b.id} className="border-b border-white/5 transition last:border-0 hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3 font-medium text-white">{b.bookingCode}</td>
                    <td className="py-2.5 pr-3 text-zinc-300">
                      {b.user.name}
                      <br />
                      <span className="text-xs text-zinc-500">{b.user.email}</span>
                    </td>
                    <td className="py-2.5 pr-3 text-zinc-300">
                      {b.vehicle.brand} {b.vehicle.model}
                      <br />
                      <span className="text-xs text-zinc-500">{b.vehicle.plateNumber}</span>
                    </td>
                    <td className="py-2.5 pr-3 text-zinc-300">{b.serviceType.name}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap text-zinc-300">
                      {fmtDate(b.scheduledDate)} · {b.scheduledTime}
                    </td>
                    <td className="py-2.5 pr-3 text-zinc-300">{BOOKING_STATUS_LABEL[b.status] ?? b.status}</td>
                    <td className="py-2.5 whitespace-nowrap text-zinc-300">{rupiah(b.serviceType.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {bookings.length > 100 && (
              <p className="mt-3 text-xs text-zinc-500">
                Menampilkan 100 baris pertama. Export CSV untuk semua data.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#0B0D10]/60 p-4">
      <p className="text-xs text-zinc-400">{label}</p>
      <p className="mt-2 text-xl font-bold tracking-tight text-white">{value}</p>
    </div>
  );
}
