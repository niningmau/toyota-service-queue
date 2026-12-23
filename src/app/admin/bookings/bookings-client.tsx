"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BOOKING_STATUS_LABEL,
  DEMO_SLOTS,
  MECHANIC_OPTIONS,
  STALL_OPTIONS,
} from "@/lib/constants";

type Log = {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  note: string | null;
  createdAt: string;
  actor: { id: string; name: string; role: string } | null;
};

type Booking = {
  id: string;
  bookingCode: string;
  scheduledDate: string;
  scheduledTime: string;
  status: string;
  complaint: string | null;
  adminNote: string | null;
  cancelledBy: string | null;
  stall: string | null;
  mechanic: string | null;
  user: { id: string; name: string; email: string };
  vehicle: { id: string; brand: string; model: string; plateNumber: string; color: string | null; year: number | null };
  serviceType: { id: string; name: string; durationMinutes: number; price: number; slotCapacity: number };
  logs: Log[];
};

type CustomerOption = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  vehicles: Array<{
    id: string;
    plateNumber: string;
    brand: string;
    model: string;
    year: number | null;
    color: string | null;
  }>;
};

type ServiceOption = {
  id: string;
  name: string;
  durationMinutes: number;
  price: number;
  slotCapacity: number;
};

type Filters = { status: string; q: string; date: string };

type ActionForm = { status: string; stall: string; mechanic: string; note: string };

type AddForm = {
  customerId: string;
  vehicleId: string;
  serviceTypeId: string;
  date: string;
  time: string;
  status: "TERKONFIRMASI" | "MENUNGGU_KONFIRMASI";
  stall: string;
  mechanic: string;
  complaint: string;
};

const STATUS_STYLES: Record<string, string> = {
  MENUNGGU_KONFIRMASI: "bg-amber-500/10 text-amber-300 border-amber-500/30",
  TERKONFIRMASI: "bg-sky-500/10 text-sky-300 border-sky-500/30",
  SEDANG_DIKERJAKAN: "bg-violet-500/10 text-violet-300 border-violet-500/30",
  SELESAI: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
  DIBATALKAN: "bg-white/5 text-zinc-400 border-white/10",
};

const ALLOWED_NEXT: Record<string, string[]> = {
  MENUNGGU_KONFIRMASI: ["TERKONFIRMASI", "DIBATALKAN"],
  TERKONFIRMASI: ["SEDANG_DIKERJAKAN", "DIBATALKAN"],
  SEDANG_DIKERJAKAN: ["SELESAI"],
  SELESAI: [],
  DIBATALKAN: [],
};

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-white/10 bg-[#0B0D10] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-[#EB0A1E] focus:ring-2 focus:ring-[#EB0A1E]/25 disabled:cursor-not-allowed disabled:opacity-50";
const SELECT_CLASS = `${FIELD_CLASS} [&_option]:bg-[#14171D] [&_option]:text-zinc-100`;
const LABEL_CLASS = "block text-xs font-medium text-zinc-400";

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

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

function rupiah(n: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
}

function emptyAddForm(): AddForm {
  return {
    customerId: "",
    vehicleId: "",
    serviceTypeId: "",
    date: todayStr(),
    time: DEMO_SLOTS[0],
    status: "TERKONFIRMASI",
    stall: "",
    mechanic: "",
    complaint: "",
  };
}

function initialActionForm(b: Booking): ActionForm {
  return { status: "", stall: b.stall ?? "", mechanic: b.mechanic ?? "", note: "" };
}

export default function AdminBookingsClient() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [q, setQ] = useState("");
  const [submitted, setSubmitted] = useState<Filters>({ status: "", q: "", date: "" });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [openTimeline, setOpenTimeline] = useState<Record<string, boolean>>({});
  const [openAction, setOpenAction] = useState<Record<string, boolean>>({});
  const [actionForm, setActionForm] = useState<Record<string, ActionForm>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState<AddForm>(() => emptyAddForm());
  const [addSaving, setAddSaving] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  async function load(filters: Filters = submitted) {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filters.status) params.set("status", filters.status);
      if (filters.q) params.set("q", filters.q);
      if (filters.date) params.set("date", filters.date);
      const res = await fetch(`/api/admin/bookings${params.size ? `?${params.toString()}` : ""}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal memuat antrean servis.");
      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
      setCustomers(Array.isArray(data.customers) ? data.customers : []);
      setServices(Array.isArray(data.serviceTypes) ? data.serviceTypes : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyFilter(e: React.FormEvent) {
    e.preventDefault();
    const next: Filters = { status: statusFilter, q: q.trim(), date: dateFilter };
    setSubmitted(next);
    void load(next);
  }

  function resetFilter() {
    setStatusFilter("");
    setDateFilter("");
    setQ("");
    const next: Filters = { status: "", q: "", date: "" };
    setSubmitted(next);
    void load(next);
  }

  function clearBanners() {
    setError(null);
    setNotice(null);
  }

  function toggleTimeline(id: string) {
    setOpenTimeline((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleActionPanel(b: Booking) {
    const willOpen = !openAction[b.id];
    setOpenAction((prev) => ({ ...prev, [b.id]: willOpen }));
    if (willOpen) {
      setActionForm((prev) => (prev[b.id] ? prev : { ...prev, [b.id]: initialActionForm(b) }));
    }
  }

  function closeActionPanel(id: string) {
    setOpenAction((prev) => ({ ...prev, [id]: false }));
    setActionForm((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  function patchActionForm(b: Booking, patch: Partial<ActionForm>) {
    setActionForm((prev) => ({
      ...prev,
      [b.id]: { ...(prev[b.id] ?? initialActionForm(b)), ...patch },
    }));
  }

  async function submitUpdate(b: Booking) {
    const form = actionForm[b.id] ?? initialActionForm(b);
    const statusChanged = Boolean(form.status) && form.status !== b.status;
    const stallChanged = form.stall !== (b.stall ?? "");
    const mechanicChanged = form.mechanic !== (b.mechanic ?? "");

    if (!statusChanged && !stallChanged && !mechanicChanged) {
      setNotice(null);
      setError("Pilih status tujuan atau ubah stall/mekanik terlebih dahulu.");
      return;
    }

    setSavingId(b.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/bookings/${b.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: statusChanged ? form.status : undefined,
          stall: form.stall,
          mechanic: form.mechanic,
          note: form.note,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal menyimpan perubahan antrean.");

      const changes: string[] = [];
      if (statusChanged) changes.push(`status menjadi ${BOOKING_STATUS_LABEL[form.status] ?? form.status}`);
      if (stallChanged || mechanicChanged) changes.push("penempatan stall/mekanik diperbarui");
      setNotice(`Antrean ${b.bookingCode} berhasil diperbarui (${changes.join(", ")}).`);
      closeActionPanel(b.id);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal mengubah status.");
    } finally {
      setSavingId(null);
    }
  }

  function openAddPanel() {
    clearBanners();
    setAddError(null);
    if (showAdd) {
      setShowAdd(false);
      return;
    }
    setAddForm((current) => {
      if (current.customerId && current.serviceTypeId) return current;
      const firstCustomer = customers.find((c) => c.id === current.customerId) ?? customers[0];
      const firstVehicle = firstCustomer?.vehicles[0];
      return {
        ...current,
        customerId: firstCustomer?.id ?? "",
        vehicleId: current.vehicleId || firstVehicle?.id || "",
        serviceTypeId: current.serviceTypeId || services[0]?.id || "",
        date: current.date || todayStr(),
      };
    });
    setShowAdd(true);
  }

  function handleAddCustomer(customerId: string) {
    const customer = customers.find((c) => c.id === customerId);
    setAddForm((prev) => ({
      ...prev,
      customerId,
      vehicleId: customer?.vehicles[0]?.id ?? "",
    }));
  }

  async function submitAdd(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    setNotice(null);
    setError(null);

    if (!addForm.customerId || !addForm.vehicleId || !addForm.serviceTypeId) {
      setAddError("Pilih customer, kendaraan, dan jenis servis terlebih dahulu.");
      return;
    }
    if (!addForm.date || !addForm.time) {
      setAddError("Tanggal dan jam antrean wajib diisi.");
      return;
    }

    setAddSaving(true);
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal menambahkan antrean.");
      const code = data?.booking?.bookingCode ? ` ${data.booking.bookingCode}` : "";
      setNotice(`Antrean${code} berhasil ditambahkan.`);
      setAddForm(emptyAddForm());
      setShowAdd(false);
      await load();
    } catch (e: unknown) {
      setAddError(e instanceof Error ? e.message : "Gagal menambahkan antrean.");
    } finally {
      setAddSaving(false);
    }
  }

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    bookings.forEach((b) => {
      counts[b.status] = (counts[b.status] ?? 0) + 1;
    });
    return counts;
  }, [bookings]);

  const selectedCustomer = customers.find((c) => c.id === addForm.customerId) ?? null;
  const availableVehicles = selectedCustomer?.vehicles ?? [];

  return (
    <div className="space-y-5 sm:space-y-6">
      <section className="rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-white sm:text-lg">Semua Antrean</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Filter berdasarkan status, tanggal, atau cari kode booking, plat nomor, dan nama customer.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddPanel}
              aria-expanded={showAdd}
              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                showAdd
                  ? "border border-white/15 bg-white/5 text-zinc-100 hover:bg-white/10"
                  : "bg-[#EB0A1E] text-white shadow-lg shadow-[#EB0A1E]/20 hover:bg-[#C80818]"
              }`}
            >
              {!showAdd && <span className="text-base leading-none">+</span>}
              {showAdd ? "Tutup Form" : "Tambah Antrean"}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {Object.entries(statusCounts).map(([status, count]) => (
              <span
                key={status}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  STATUS_STYLES[status] ?? "border-white/10 bg-white/5 text-zinc-300"
                }`}
              >
                {BOOKING_STATUS_LABEL[status] ?? status}: {count}
              </span>
            ))}
            {!loading && bookings.length === 0 && (
              <span className="text-xs text-zinc-500">Belum ada antrean pada filter ini.</span>
            )}
          </div>

          <form
            onSubmit={applyFilter}
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
          >
            <div>
              <label htmlFor="filter-status" className={LABEL_CLASS}>
                Status
              </label>
              <select
                id="filter-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={SELECT_CLASS}
              >
                <option value="">Semua status</option>
                {Object.keys(BOOKING_STATUS_LABEL).map((s) => (
                  <option key={s} value={s}>
                    {BOOKING_STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filter-date" className={LABEL_CLASS}>
                Tanggal
              </label>
              <input
                id="filter-date"
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label htmlFor="filter-q" className={LABEL_CLASS}>
                Pencarian
              </label>
              <input
                id="filter-q"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className={FIELD_CLASS}
                placeholder="Kode booking / plat / nama"
              />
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
                onClick={resetFilter}
                className="h-[38px] rounded-lg border border-white/15 bg-white/5 px-3 text-sm font-medium text-zinc-200 transition hover:bg-white/10"
              >
                Reset
              </button>
            </div>
          </form>

          {showAdd && (
            <form
              onSubmit={submitAdd}
              className="rounded-xl border border-[#EB0A1E]/30 bg-[#0B0D10]/70 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">Tambah Antrean Baru</h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    Tambahkan antrean walk-in untuk customer terdaftar lalu tentukan penempatan stall &amp; mekanik.
                  </p>
                </div>
                <span className="rounded-full border border-[#EB0A1E]/30 bg-[#EB0A1E]/10 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-red-300">
                  WALK-IN
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div>
                  <label htmlFor="add-customer" className={LABEL_CLASS}>
                    Customer *
                  </label>
                  <select
                    id="add-customer"
                    value={addForm.customerId}
                    onChange={(e) => handleAddCustomer(e.target.value)}
                    className={SELECT_CLASS}
                    required
                  >
                    <option value="">Pilih customer</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} — {c.email}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="add-vehicle" className={LABEL_CLASS}>
                    Kendaraan *
                  </label>
                  <select
                    id="add-vehicle"
                    value={addForm.vehicleId}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, vehicleId: e.target.value }))}
                    className={SELECT_CLASS}
                    required
                    disabled={availableVehicles.length === 0}
                  >
                    <option value="">
                      {availableVehicles.length ? "Pilih kendaraan" : "Belum ada kendaraan"}
                    </option>
                    {availableVehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.plateNumber} · {v.brand} {v.model}
                        {v.year ? ` (${v.year})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="add-service" className={LABEL_CLASS}>
                    Jenis Servis *
                  </label>
                  <select
                    id="add-service"
                    value={addForm.serviceTypeId}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, serviceTypeId: e.target.value }))}
                    className={SELECT_CLASS}
                    required
                  >
                    <option value="">Pilih jenis servis</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} — {rupiah(s.price)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="add-status" className={LABEL_CLASS}>
                    Status Awal *
                  </label>
                  <select
                    id="add-status"
                    value={addForm.status}
                    onChange={(e) =>
                      setAddForm((prev) => ({
                        ...prev,
                        status: e.target.value as AddForm["status"],
                      }))
                    }
                    className={SELECT_CLASS}
                  >
                    <option value="TERKONFIRMASI">Terkonfirmasi (langsung antre)</option>
                    <option value="MENUNGGU_KONFIRMASI">Menunggu Konfirmasi</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="add-date" className={LABEL_CLASS}>
                    Tanggal *
                  </label>
                  <input
                    id="add-date"
                    type="date"
                    value={addForm.date}
                    min={todayStr()}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, date: e.target.value }))}
                    className={FIELD_CLASS}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="add-time" className={LABEL_CLASS}>
                    Jam *
                  </label>
                  <select
                    id="add-time"
                    value={addForm.time}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, time: e.target.value }))}
                    className={SELECT_CLASS}
                    required
                  >
                    {DEMO_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot} WIB
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="add-stall" className={LABEL_CLASS}>
                    Stall (opsional)
                  </label>
                  <select
                    id="add-stall"
                    value={addForm.stall}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, stall: e.target.value }))}
                    className={SELECT_CLASS}
                  >
                    <option value="">Belum ditentukan</option>
                    {STALL_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="add-mechanic" className={LABEL_CLASS}>
                    Mekanik (opsional)
                  </label>
                  <select
                    id="add-mechanic"
                    value={addForm.mechanic}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, mechanic: e.target.value }))}
                    className={SELECT_CLASS}
                  >
                    <option value="">Belum ditentukan</option>
                    {MECHANIC_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3">
                <label htmlFor="add-complaint" className={LABEL_CLASS}>
                  Keluhan customer (opsional)
                </label>
                <textarea
                  id="add-complaint"
                  value={addForm.complaint}
                  onChange={(e) => setAddForm((prev) => ({ ...prev, complaint: e.target.value }))}
                  className={FIELD_CLASS}
                  rows={2}
                  maxLength={500}
                  placeholder="Contoh: servis berkala, ada bunyi saat rem"
                />
              </div>

              {addError && (
                <div
                  role="alert"
                  className="mt-3 rounded-lg border border-red-500/40 bg-red-950/50 px-3.5 py-2.5 text-sm text-red-200"
                >
                  {addError}
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={addSaving || customers.length === 0 || services.length === 0}
                  className="rounded-lg bg-[#EB0A1E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#C80818] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                  {addSaving ? "Menyimpan..." : "Simpan Antrean"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAdd(false);
                    setAddError(null);
                    setAddForm(emptyAddForm());
                  }}
                  className="rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10 sm:text-sm"
                >
                  Batal
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {(error || notice) && (
        <div className="space-y-2">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </div>
          )}
          {notice && (
            <div
              role="status"
              className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200"
            >
              {notice}
            </div>
          )}
        </div>
      )}

      <section className="rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white sm:text-lg">Daftar Antrean</h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {loading ? "Memuat antrean..." : `${bookings.length} antrean ditampilkan`}
            </p>
          </div>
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
          <div className="mt-4 space-y-3" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="animate-pulse rounded-xl border border-white/10 bg-[#0B0D10]/50 p-4 sm:p-5">
                <div className="h-4 w-32 rounded bg-white/10" />
                <div className="mt-3 h-3 w-2/3 rounded bg-white/5" />
                <div className="mt-2 h-3 w-1/2 rounded bg-white/5" />
              </div>
            ))}
            <p className="pt-1 text-sm text-zinc-500">Memuat booking...</p>
          </div>
        ) : bookings.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/15 bg-[#0B0D10]/50 p-5 text-sm text-zinc-400">
            Tidak ada antrean yang cocok dengan filter saat ini.
          </div>
        ) : (
          <div className="mt-4 space-y-3.5 sm:space-y-4">
            {bookings.map((b) => {
              const nextStatuses = ALLOWED_NEXT[b.status] ?? [];
              const canEditPlacement = b.status !== "DIBATALKAN";
              const canOpenAction = nextStatuses.length > 0 || canEditPlacement;
              const isActionOpen = Boolean(openAction[b.id]);
              const form = actionForm[b.id] ?? initialActionForm(b);

              return (
                <article
                  key={b.id}
                  className="rounded-xl border border-white/10 bg-[#0B0D10]/50 p-4 transition hover:border-white/20 sm:p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold tracking-wide text-white">{b.bookingCode}</p>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                            STATUS_STYLES[b.status] ?? "border-white/10 bg-white/5 text-zinc-300"
                          }`}
                        >
                          {BOOKING_STATUS_LABEL[b.status] ?? b.status}
                        </span>
                        {b.cancelledBy && (
                          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-zinc-400">
                            Dibatalkan oleh {b.cancelledBy}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <InfoRow
                          label="Customer"
                          value={b.user.name}
                          sub={b.user.email}
                        />
                        <InfoRow
                          label="Kendaraan"
                          value={`${b.vehicle.brand} ${b.vehicle.model} · ${b.vehicle.plateNumber}`}
                          sub={[b.vehicle.year, b.vehicle.color].filter(Boolean).join(" · ") || undefined}
                        />
                        <InfoRow
                          label="Layanan"
                          value={b.serviceType.name}
                          sub={`${rupiah(b.serviceType.price)} · ${b.serviceType.durationMinutes} menit · kapasitas ${b.serviceType.slotCapacity}/jam`}
                        />
                        <InfoRow
                          label="Jadwal"
                          value={fmtDate(b.scheduledDate)}
                          sub={`${b.scheduledTime} WIB`}
                        />
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                            b.stall
                              ? "border-[#EB0A1E]/30 bg-[#EB0A1E]/10 text-red-200"
                              : "border-white/10 bg-white/5 text-zinc-400"
                          }`}
                        >
                          Stall: {b.stall ?? "Belum ditentukan"}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                            b.mechanic
                              ? "border-sky-500/30 bg-sky-500/10 text-sky-200"
                              : "border-white/10 bg-white/5 text-zinc-400"
                          }`}
                        >
                          Mekanik: {b.mechanic ?? "Belum ditentukan"}
                        </span>
                      </div>

                      {b.complaint && (
                        <p className="mt-3 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2 text-xs leading-relaxed text-zinc-300">
                          <span className="font-medium text-zinc-200">Keluhan customer:</span> {b.complaint}
                        </p>
                      )}
                      {b.adminNote && (
                        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                          <span className="font-medium text-zinc-200">Catatan admin:</span> {b.adminNote}
                        </p>
                      )}
                    </div>

                    <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-56 lg:flex-col">
                      <button
                        type="button"
                        onClick={() => toggleTimeline(b.id)}
                        aria-expanded={Boolean(openTimeline[b.id])}
                        className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
                      >
                        {openTimeline[b.id] ? "Sembunyikan Timeline" : "Lihat Timeline"}
                      </button>
                      {canOpenAction && (
                        <button
                          type="button"
                          onClick={() => toggleActionPanel(b)}
                          aria-expanded={isActionOpen}
                          className={`w-full rounded-lg px-3 py-2 text-xs font-semibold transition ${
                            isActionOpen
                              ? "border border-white/15 bg-white/5 text-zinc-100 hover:bg-white/10"
                              : "bg-[#EB0A1E] text-white shadow-lg shadow-[#EB0A1E]/20 hover:bg-[#C80818]"
                          }`}
                        >
                          {isActionOpen
                            ? "Tutup Aksi"
                            : nextStatuses.length > 0
                              ? "Ubah Status / Penempatan"
                              : "Ubah Stall / Mekanik"}
                        </button>
                      )}
                    </div>
                  </div>

                  {isActionOpen && canOpenAction && (
                    <div className="mt-4 rounded-xl border border-[#EB0A1E]/25 bg-[#14171D] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-300">
                          Ubah Status &amp; Penempatan
                        </p>
                        <span className="text-[11px] text-zinc-500">
                          Status saat ini: {BOOKING_STATUS_LABEL[b.status] ?? b.status}
                        </span>
                      </div>

                      {nextStatuses.length === 0 && (
                        <p className="mt-2 text-xs text-zinc-500">
                          {b.status === "SELESAI"
                            ? "Status akhir — status tidak dapat diubah lagi, tetapi stall/mekanik masih bisa diperbarui."
                            : "Antrean yang dibatalkan tidak dapat diubah."}
                        </p>
                      )}

                      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        <div>
                          <label htmlFor={`status-${b.id}`} className={LABEL_CLASS}>
                            Status tujuan
                          </label>
                          <select
                            id={`status-${b.id}`}
                            value={form.status}
                            onChange={(e) => patchActionForm(b, { status: e.target.value })}
                            disabled={nextStatuses.length === 0}
                            className={SELECT_CLASS}
                          >
                            <option value="">
                              {nextStatuses.length > 0
                                ? "— Tidak mengubah status —"
                                : "Tidak ada transisi status"}
                            </option>
                            {nextStatuses.map((s) => (
                              <option key={s} value={s}>
                                {BOOKING_STATUS_LABEL[s] ?? s}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label htmlFor={`stall-${b.id}`} className={LABEL_CLASS}>
                            Stall
                          </label>
                          <select
                            id={`stall-${b.id}`}
                            value={form.stall}
                            onChange={(e) => patchActionForm(b, { stall: e.target.value })}
                            className={SELECT_CLASS}
                          >
                            <option value="">Belum ditentukan</option>
                            {STALL_OPTIONS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                            {form.stall &&
                              !(STALL_OPTIONS as readonly string[]).includes(form.stall) && (
                                <option value={form.stall}>{form.stall}</option>
                              )}
                          </select>
                        </div>
                        <div>
                          <label htmlFor={`mechanic-${b.id}`} className={LABEL_CLASS}>
                            Mekanik
                          </label>
                          <select
                            id={`mechanic-${b.id}`}
                            value={form.mechanic}
                            onChange={(e) => patchActionForm(b, { mechanic: e.target.value })}
                            className={SELECT_CLASS}
                          >
                            <option value="">Belum ditentukan</option>
                            {MECHANIC_OPTIONS.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                            {form.mechanic &&
                              !(MECHANIC_OPTIONS as readonly string[]).includes(form.mechanic) && (
                                <option value={form.mechanic}>{form.mechanic}</option>
                              )}
                          </select>
                        </div>
                        <div className="sm:col-span-2 xl:col-span-3">
                          <label htmlFor={`note-${b.id}`} className={LABEL_CLASS}>
                            Catatan (opsional)
                          </label>
                          <textarea
                            id={`note-${b.id}`}
                            value={form.note}
                            onChange={(e) => patchActionForm(b, { note: e.target.value })}
                            className={FIELD_CLASS}
                            rows={2}
                            maxLength={500}
                            placeholder="Contoh: kendaraan sudah masuk Stall 2 dan dikerjakan mekanik"
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void submitUpdate(b)}
                          disabled={savingId === b.id}
                          className="rounded-lg bg-[#EB0A1E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#C80818] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {savingId === b.id ? "Menyimpan..." : "Simpan Perubahan"}
                        </button>
                        <button
                          type="button"
                          onClick={() => closeActionPanel(b.id)}
                          className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  )}

                  {openTimeline[b.id] && (
                    <div className="mt-4 border-t border-white/10 pt-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                        Timeline Status
                      </p>
                      {b.logs.length === 0 ? (
                        <p className="mt-3 text-sm text-zinc-500">Belum ada log status.</p>
                      ) : (
                        <ol className="mt-3 space-y-3">
                          {b.logs.map((log, idx) => (
                            <li key={log.id} className="flex gap-3">
                              <div className="flex flex-col items-center">
                                <span
                                  className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                                    idx === b.logs.length - 1 ? "bg-[#EB0A1E]" : "bg-zinc-600"
                                  }`}
                                />
                                {idx !== b.logs.length - 1 && <span className="mt-1 w-px flex-1 bg-white/10" />}
                              </div>
                              <div className="min-w-0 pb-2">
                                <p className="text-sm font-medium text-zinc-100">
                                  {log.fromStatus
                                    ? `${BOOKING_STATUS_LABEL[log.fromStatus] ?? log.fromStatus} → `
                                    : ""}
                                  {BOOKING_STATUS_LABEL[log.toStatus] ?? log.toStatus}
                                </p>
                                <p className="text-xs text-zinc-500">
                                  {fmtDateTime(log.createdAt)}
                                  {log.actor ? ` · ${log.actor.name} (${log.actor.role})` : ""}
                                </p>
                                {log.note && (
                                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">{log.note}</p>
                                )}
                              </div>
                            </li>
                          ))}
                        </ol>
                      )}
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

function InfoRow({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{label}</p>
      <p className="mt-0.5 break-words text-sm text-zinc-100">{value}</p>
      {sub && <p className="break-words text-xs text-zinc-500">{sub}</p>}
    </div>
  );
}
