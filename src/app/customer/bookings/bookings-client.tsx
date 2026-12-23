"use client";

import { useEffect, useMemo, useState } from "react";
import { BOOKING_STATUS_LABEL } from "@/lib/constants";

type Vehicle = { id: string; plateNumber: string; model: string; brand: string };
type ServiceType = { id: string; name: string; description: string | null; durationMinutes: number; price: number; slotCapacity: number };
type Slot = { time: string; capacity: number; used: number; remaining: number; available: boolean };
type BookingLog = { id: string; fromStatus: string | null; toStatus: string; note: string | null; createdAt: string; actor: { name: string; role: string } | null };
type Booking = {
  id: string;
  bookingCode: string;
  scheduledDate: string;
  scheduledTime: string;
  status: string;
  complaint: string | null;
  adminNote: string | null;
  stall?: string | null;
  mechanic?: string | null;
  vehicle: { id: string; plateNumber: string; model: string; brand: string };
  serviceType: { id: string; name: string; durationMinutes: number; price: number };
  logs: BookingLog[];
};

const STATUS_STYLES: Record<string, string> = {
  MENUNGGU_KONFIRMASI: "bg-amber-500/10 text-amber-300 border-amber-500/30",
  TERKONFIRMASI: "bg-sky-500/10 text-sky-300 border-sky-500/30",
  SEDANG_DIKERJAKAN: "bg-violet-500/10 text-violet-300 border-violet-500/30",
  SELESAI: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
  DIBATALKAN: "bg-white/5 text-zinc-400 border-white/10",
};

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-white/10 bg-[#0B0D10] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-[#EB0A1E] focus:ring-2 focus:ring-[#EB0A1E]/25 disabled:cursor-not-allowed disabled:opacity-50";
const SELECT_CLASS = `${FIELD_CLASS} [&_option]:bg-[#14171D] [&_option]:text-zinc-100`;
const LABEL_CLASS = "block text-sm font-medium text-zinc-300";
const CARD_CLASS = "rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6";
const BTN_SECONDARY =
  "rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60";

function fmtDate(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}
function fmtDateTime(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function todayStr() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function rupiah(n: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
}

export default function BookingsClient() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsMeta, setSlotsMeta] = useState<{ capacity?: number; name?: string }>({});
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cancelingId, setCancelingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [openTimeline, setOpenTimeline] = useState<Record<string, boolean>>({});

  const [form, setForm] = useState({
    vehicleId: "",
    serviceTypeId: "",
    date: todayStr(),
    time: "",
    complaint: "",
  });

  async function loadBase() {
    setLoading(true);
    setError(null);
    try {
      const [vRes, sRes, bRes] = await Promise.all([
        fetch("/api/customer/vehicles", { cache: "no-store" }),
        fetch("/api/customer/service-types", { cache: "no-store" }),
        fetch("/api/customer/bookings", { cache: "no-store" }),
      ]);
      const [vData, sData, bData] = await Promise.all([
        vRes.json().catch(() => ({})),
        sRes.json().catch(() => ({})),
        bRes.json().catch(() => ({})),
      ]);
      if (!vRes.ok) throw new Error(vData?.error || "Gagal memuat kendaraan.");
      if (!sRes.ok) throw new Error(sData?.error || "Gagal memuat jenis servis.");
      if (!bRes.ok) throw new Error(bData?.error || "Gagal memuat booking.");
      setVehicles(Array.isArray(vData.vehicles) ? vData.vehicles : []);
      setServiceTypes(Array.isArray(sData.serviceTypes) ? sData.serviceTypes : []);
      setBookings(Array.isArray(bData.bookings) ? bData.bookings : []);
      // default selections
      setForm((prev) => ({
        ...prev,
        vehicleId: prev.vehicleId || (vData.vehicles?.[0]?.id ?? ""),
        serviceTypeId: prev.serviceTypeId || (sData.serviceTypes?.[0]?.id ?? ""),
      }));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }

  async function loadBookingsOnly() {
    const res = await fetch("/api/customer/bookings", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (res.ok) setBookings(Array.isArray(data.bookings) ? data.bookings : []);
  }

  async function loadSlots(serviceTypeId: string, date: string) {
    if (!serviceTypeId || !date) {
      setSlots([]);
      return;
    }
    setSlotsLoading(true);
    try {
      const res = await fetch(
        `/api/customer/bookings?date=${encodeURIComponent(date)}&serviceTypeId=${encodeURIComponent(serviceTypeId)}`,
        { cache: "no-store" },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal memuat slot.");
      const nextSlots: Slot[] = Array.isArray(data.slots) ? data.slots : [];
      setSlots(nextSlots);
      setSlotsMeta({ capacity: data.serviceType?.slotCapacity, name: data.serviceType?.name });
      // reset selected time if no longer available
      setForm((prev) => {
        if (!prev.time) return prev;
        const found = nextSlots.find((s) => s.time === prev.time);
        if (!found || !found.available) return { ...prev, time: "" };
        return prev;
      });
    } catch (e: unknown) {
      setSlots([]);
      setError(e instanceof Error ? e.message : "Gagal memuat slot.");
    } finally {
      setSlotsLoading(false);
    }
  }

  useEffect(() => {
    void loadBase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    void loadSlots(form.serviceTypeId, form.date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.serviceTypeId, form.date]);

  const selectedService = useMemo(
    () => serviceTypes.find((s) => s.id === form.serviceTypeId),
    [serviceTypes, form.serviceTypeId],
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!form.vehicleId) {
      setError("Pilih kendaraan terlebih dahulu.");
      return;
    }
    if (!form.serviceTypeId) {
      setError("Pilih jenis servis.");
      return;
    }
    if (!form.date) {
      setError("Pilih tanggal booking.");
      return;
    }
    if (!form.time) {
      setError("Pilih jam/slot booking.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/customer/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal membuat booking.");
      setNotice(`Booking ${data.booking?.bookingCode ?? ""} berhasil dibuat. Status: Menunggu Konfirmasi.`);
      setForm((prev) => ({ ...prev, time: "", complaint: "" }));
      await Promise.all([loadBookingsOnly(), loadSlots(form.serviceTypeId, form.date)]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal membuat booking.");
    } finally {
      setSubmitting(false);
    }
  }

  async function cancelBooking(id: string) {
    const b = bookings.find((x) => x.id === id);
    if (!b) return;
    if (!confirm(`Batalkan booking ${b.bookingCode}?`)) return;
    setCancelingId(id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/customer/bookings/${id}/cancel`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal membatalkan booking.");
      setNotice(`Booking ${b.bookingCode} berhasil dibatalkan.`);
      await Promise.all([loadBookingsOnly(), loadSlots(form.serviceTypeId, form.date)]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal membatalkan booking.");
    } finally {
      setCancelingId(null);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid gap-5 sm:gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <section className={CARD_CLASS}>
          <h2 className="text-base font-semibold text-white sm:text-lg">Buat Booking Servis</h2>
          <p className="mt-1 text-sm text-zinc-400">Pilih kendaraan, jenis servis, dan slot waktu yang tersedia.</p>

          {vehicles.length === 0 && !loading ? (
            <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
              Anda belum memiliki kendaraan. Tambahkan kendaraan dulu di menu{" "}
              <a href="/customer/vehicles" className="font-semibold underline">
                Kendaraan Saya
              </a>
              .
            </div>
          ) : null}

          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="booking-vehicle" className={LABEL_CLASS}>
                Kendaraan *
              </label>
              <select
                id="booking-vehicle"
                value={form.vehicleId}
                onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
                className={SELECT_CLASS}
                required
              >
                <option value="">-- Pilih kendaraan --</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.brand} {v.model} - {v.plateNumber}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="booking-service" className={LABEL_CLASS}>
                Jenis Servis *
              </label>
              <select
                id="booking-service"
                value={form.serviceTypeId}
                onChange={(e) => setForm({ ...form, serviceTypeId: e.target.value, time: "" })}
                className={SELECT_CLASS}
                required
              >
                <option value="">-- Pilih jenis servis --</option>
                {serviceTypes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.durationMinutes} menit)
                  </option>
                ))}
              </select>
              {selectedService && (
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                  {selectedService.description || "Tanpa deskripsi"} · Estimasi {selectedService.durationMinutes}{" "}
                  menit · {rupiah(selectedService.price)} · Kapasitas {selectedService.slotCapacity}/slot
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="booking-date" className={LABEL_CLASS}>
                  Tanggal *
                </label>
                <input
                  id="booking-date"
                  type="date"
                  value={form.date}
                  min={todayStr()}
                  onChange={(e) => setForm({ ...form, date: e.target.value, time: "" })}
                  className={FIELD_CLASS}
                  required
                />
              </div>
              <div>
                <label htmlFor="booking-time" className={LABEL_CLASS}>
                  Jam / Slot *
                </label>
                <select
                  id="booking-time"
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                  className={SELECT_CLASS}
                  required
                  disabled={!form.date || !form.serviceTypeId || slotsLoading}
                >
                  <option value="">{slotsLoading ? "Memuat slot..." : "-- Pilih slot --"}</option>
                  {slots.map((slot) => (
                    <option key={slot.time} value={slot.time} disabled={!slot.available}>
                      {slot.time} {slot.available ? `(sisa ${slot.remaining}/${slot.capacity})` : "(penuh)"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="booking-complaint" className={LABEL_CLASS}>
                Keluhan / Catatan (opsional)
              </label>
              <textarea
                id="booking-complaint"
                value={form.complaint}
                onChange={(e) => setForm({ ...form, complaint: e.target.value })}
                className={FIELD_CLASS}
                rows={3}
                maxLength={500}
                placeholder="Contoh: ada bunyi saat rem, AC kurang dingin, dll."
              />
            </div>

            <div className="rounded-lg border border-white/10 bg-[#0B0D10]/60 p-3 text-xs leading-relaxed text-zinc-400">
              <p className="font-medium text-zinc-200">Aturan booking</p>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                <li>Slot yang penuh tidak bisa dipilih.</li>
                <li>
                  Status awal booking: <span className="font-medium text-zinc-200">Menunggu Konfirmasi</span>.
                </li>
                <li>Booking bisa dibatalkan selama belum masuk tahap pengerjaan.</li>
              </ul>
            </div>

            {error && (
              <div role="alert" className="rounded-lg border border-red-500/40 bg-red-950/50 px-3.5 py-2.5 text-sm text-red-200">
                {error}
              </div>
            )}
            {notice && (
              <div role="status" className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2.5 text-sm text-emerald-200">
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || loading || vehicles.length === 0}
              className="inline-flex w-full items-center justify-center rounded-lg bg-[#EB0A1E] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#EB0A1E]/20 transition hover:bg-[#C80818] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {submitting ? "Membuat booking..." : "Buat Booking"}
            </button>
          </form>
        </section>

        <section className={CARD_CLASS}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-white sm:text-lg">Ketersediaan Slot</h2>
              <p className="mt-1 text-sm text-zinc-400">
                {form.date ? fmtDate(form.date) : "Pilih tanggal"} {slotsMeta.name ? `· ${slotsMeta.name}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadSlots(form.serviceTypeId, form.date)}
              className={`${BTN_SECONDARY} shrink-0`}
            >
              Refresh
            </button>
          </div>

          {!form.serviceTypeId || !form.date ? (
            <p className="mt-4 text-sm text-zinc-500">Pilih jenis servis dan tanggal untuk melihat slot.</p>
          ) : slotsLoading ? (
            <p className="mt-4 text-sm text-zinc-500">Memuat ketersediaan slot...</p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {slots.map((slot) => {
                const selected = form.time === slot.time;
                return (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setForm((prev) => ({ ...prev, time: slot.time }))}
                    className={`rounded-xl border px-3 py-3 text-left transition ${
                      selected
                        ? "border-[#EB0A1E] bg-[#EB0A1E]/15"
                        : slot.available
                          ? "border-white/10 bg-[#0B0D10]/60 hover:border-[#EB0A1E]/50 hover:bg-[#EB0A1E]/10"
                          : "cursor-not-allowed border-white/5 bg-white/[0.02] opacity-70"
                    }`}
                  >
                    <p className="text-sm font-semibold text-white">{slot.time}</p>
                    <p className={`mt-1 text-xs ${slot.available ? "text-emerald-300" : "text-zinc-500"}`}>
                      {slot.available
                        ? `Tersedia (${slot.remaining}/${slot.capacity})`
                        : `Penuh (${slot.used}/${slot.capacity})`}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
          <p className="mt-4 text-xs leading-relaxed text-zinc-500">
            Kapasitas dihitung per jenis servis pada tanggal &amp; jam yang sama (booking aktif saja).
          </p>
        </section>
      </div>

      <section className={CARD_CLASS}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white sm:text-lg">Riwayat &amp; Status Booking</h2>
            <p className="mt-1 text-sm text-zinc-400">
              Lihat timeline status dan batalkan booking bila masih memungkinkan.
            </p>
          </div>
          <button type="button" onClick={() => void loadBase()} className={BTN_SECONDARY}>
            Muat ulang
          </button>
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-zinc-500">Memuat booking...</p>
        ) : bookings.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/15 bg-[#0B0D10]/50 p-5 text-sm text-zinc-400">
            Belum ada booking. Buat booking servis pertama Anda melalui form di atas.
          </div>
        ) : (
          <div className="mt-4 space-y-3.5 sm:space-y-4">
            {bookings.map((b) => {
              const canCancel = b.status === "MENUNGGU_KONFIRMASI" || b.status === "TERKONFIRMASI";
              const isOpen = !!openTimeline[b.id];
              return (
                <article key={b.id} className="rounded-xl border border-white/10 bg-[#0B0D10]/50 p-4 transition hover:border-white/20">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold tracking-wide text-white">{b.bookingCode}</p>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                            STATUS_STYLES[b.status] ?? "border-white/10 bg-white/5 text-zinc-400"
                          }`}
                        >
                          {BOOKING_STATUS_LABEL[b.status] ?? b.status}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-zinc-200">{b.serviceType.name}</p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {b.vehicle.brand} {b.vehicle.model} · {b.vehicle.plateNumber}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        Jadwal: {fmtDate(b.scheduledDate)} · {b.scheduledTime} WIB
                      </p>
                      {(b.stall || b.mechanic) && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {b.stall && (
                            <span className="rounded-md border border-[#EB0A1E]/30 bg-[#EB0A1E]/10 px-2 py-0.5 text-[11px] font-medium text-red-200">
                              Stall: {b.stall}
                            </span>
                          )}
                          {b.mechanic && (
                            <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-200">
                              Mekanik: {b.mechanic}
                            </span>
                          )}
                        </div>
                      )}
                      {b.complaint && (
                        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                          <span className="font-medium text-zinc-200">Keluhan:</span> {b.complaint}
                        </p>
                      )}
                      {b.adminNote && (
                        <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                          <span className="font-medium text-zinc-200">Catatan admin:</span> {b.adminNote}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2 md:shrink-0 md:flex-col">
                      <button
                        type="button"
                        onClick={() => setOpenTimeline((prev) => ({ ...prev, [b.id]: !prev[b.id] }))}
                        aria-expanded={isOpen}
                        className={BTN_SECONDARY}
                      >
                        {isOpen ? "Sembunyikan Timeline" : "Lihat Timeline"}
                      </button>
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => void cancelBooking(b.id)}
                          disabled={cancelingId === b.id}
                          className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {cancelingId === b.id ? "Membatalkan..." : "Batalkan Booking"}
                        </button>
                      )}
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-4 border-t border-white/10 pt-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Timeline Status</p>
                      <div className="mt-3 space-y-3">
                        {b.logs.length === 0 ? (
                          <p className="text-sm text-zinc-500">Belum ada log status.</p>
                        ) : (
                          b.logs.map((log, idx) => (
                            <div key={log.id} className="flex gap-3">
                              <div className="flex flex-col items-center">
                                <span
                                  className={`mt-1 h-2.5 w-2.5 rounded-full ${
                                    idx === b.logs.length - 1 ? "bg-[#EB0A1E]" : "bg-zinc-600"
                                  }`}
                                />
                                {idx !== b.logs.length - 1 && <span className="mt-1 h-full w-px bg-white/10" />}
                              </div>
                              <div className="pb-2">
                                <p className="text-sm font-medium text-zinc-100">
                                  {BOOKING_STATUS_LABEL[log.toStatus] ?? log.toStatus}
                                </p>
                                <p className="text-xs text-zinc-500">
                                  {fmtDateTime(log.createdAt)}
                                  {log.actor ? ` · ${log.actor.name} (${log.actor.role})` : ""}
                                </p>
                                {log.note && <p className="mt-1 text-xs leading-relaxed text-zinc-400">{log.note}</p>}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
