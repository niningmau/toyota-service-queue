"use client";

import { useEffect, useState } from "react";

type Service = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  price: number;
  slotCapacity: number;
  isActive: boolean;
  _count: { bookings: number };
};

type FormState = {
  name: string;
  description: string;
  durationMinutes: string;
  price: string;
  slotCapacity: string;
  isActive: boolean;
};

const emptyForm: FormState = { name: "", description: "", durationMinutes: "60", price: "0", slotCapacity: "2", isActive: true };

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-white/10 bg-[#0B0D10] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-[#EB0A1E] focus:ring-2 focus:ring-[#EB0A1E]/25";

function rupiah(n: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
}

export default function AdminServicesClient() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/services", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal memuat jenis servis.");
      setServices(Array.isArray(data.services) ? data.services : []);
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

  function startEdit(s: Service) {
    setEditingId(s.id);
    setForm({
      name: s.name,
      description: s.description ?? "",
      durationMinutes: String(s.durationMinutes),
      price: String(s.price),
      slotCapacity: String(s.slotCapacity),
      isActive: s.isActive,
    });
    setError(null);
    setNotice(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        durationMinutes: Number(form.durationMinutes),
        price: Number(form.price),
        slotCapacity: Number(form.slotCapacity),
        isActive: form.isActive,
      };
      const res = await fetch(editingId ? `/api/admin/services/${editingId}` : "/api/admin/services", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal menyimpan jenis servis.");
      setNotice(editingId ? "Jenis servis berhasil diperbarui." : "Jenis servis berhasil ditambahkan.");
      cancelEdit();
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(s: Service) {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/services/${s.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: s.name,
          description: s.description ?? "",
          durationMinutes: s.durationMinutes,
          price: s.price,
          slotCapacity: s.slotCapacity,
          isActive: !s.isActive,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal mengubah status aktif.");
      setNotice(s.isActive ? "Jenis servis dinonaktifkan." : "Jenis servis diaktifkan.");
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal mengubah status.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-5 sm:gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className="rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
        <h2 className="text-base font-semibold text-white sm:text-lg">
          {editingId ? "Edit Jenis Servis" : "Tambah Jenis Servis"}
        </h2>
        <p className="mt-1 text-sm text-zinc-400">Atur durasi, harga dummy, dan kapasitas slot per jam.</p>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="service-name" className="block text-sm font-medium text-zinc-300">
              Nama Servis *
            </label>
            <input
              id="service-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={FIELD_CLASS}
              maxLength={80}
              required
              placeholder="Contoh: Servis Berkala 10.000 km"
            />
          </div>
          <div>
            <label htmlFor="service-description" className="block text-sm font-medium text-zinc-300">
              Deskripsi
            </label>
            <textarea
              id="service-description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={FIELD_CLASS}
              rows={3}
              maxLength={500}
              placeholder="Penjelasan singkat paket servis"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="service-duration" className="block text-sm font-medium text-zinc-300">
                Durasi (menit) *
              </label>
              <input
                id="service-duration"
                type="number"
                min={15}
                max={480}
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                className={FIELD_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="service-price" className="block text-sm font-medium text-zinc-300">
                Harga (IDR) *
              </label>
              <input
                id="service-price"
                type="number"
                min={0}
                step={1000}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className={FIELD_CLASS}
                required
              />
            </div>
            <div>
              <label htmlFor="service-slot" className="block text-sm font-medium text-zinc-300">
                Slot / Jam *
              </label>
              <input
                id="service-slot"
                type="number"
                min={1}
                max={20}
                value={form.slotCapacity}
                onChange={(e) => setForm({ ...form, slotCapacity: e.target.value })}
                className={FIELD_CLASS}
                required
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="h-4 w-4 rounded border-white/20 bg-[#0B0D10] accent-[#EB0A1E]"
            />
            Aktif (bisa di-booking customer)
          </label>

          {error && (
            <div role="alert" className="rounded-lg border border-red-500/40 bg-red-950/50 px-3 py-2 text-sm text-red-200">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200">
              {notice}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#EB0A1E] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#EB0A1E]/20 transition hover:bg-[#C80818] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Tambah Servis"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-white/10"
              >
                Batal
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white sm:text-lg">Daftar Jenis Servis</h2>
            <p className="mt-1 text-sm text-zinc-400">{services.length} jenis servis terdaftar.</p>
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
          <p className="mt-4 text-sm text-zinc-500">Memuat data...</p>
        ) : services.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/15 bg-[#0B0D10]/50 p-5 text-sm text-zinc-400">
            Belum ada jenis servis.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {services.map((s) => (
              <div
                key={s.id}
                className={`rounded-xl border p-4 transition ${
                  s.isActive
                    ? "border-white/10 bg-[#0B0D10]/50 hover:border-white/20"
                    : "border-white/10 bg-white/[0.02] opacity-75"
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-white">{s.name}</p>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          s.isActive
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                            : "border-white/10 bg-white/5 text-zinc-400"
                        }`}
                      >
                        {s.isActive ? "AKTIF" : "NONAKTIF"}
                      </span>
                    </div>
                    {s.description && (
                      <p className="mt-1 text-xs leading-5 text-zinc-400">{s.description}</p>
                    )}
                    <p className="mt-2 text-xs text-zinc-500">
                      Durasi {s.durationMinutes} menit · {rupiah(s.price)} · Kapasitas {s.slotCapacity}/jam ·{" "}
                      {s._count.bookings} booking
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(s)}
                      className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleActive(s)}
                      disabled={saving}
                      className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-60"
                    >
                      {s.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
