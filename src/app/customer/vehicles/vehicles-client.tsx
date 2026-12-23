"use client";

import { useEffect, useState } from "react";

type Vehicle = {
  id: string;
  plateNumber: string;
  brand: string;
  model: string;
  year: number | null;
  color: string | null;
};

type FormState = {
  plateNumber: string;
  model: string;
  year: string;
  color: string;
};

const emptyForm: FormState = { plateNumber: "", model: "", year: "", color: "" };

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-white/10 bg-[#0B0D10] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-[#EB0A1E] focus:ring-2 focus:ring-[#EB0A1E]/25";

export default function VehiclesClient() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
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
      const res = await fetch("/api/customer/vehicles", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal memuat kendaraan.");
      setVehicles(Array.isArray(data.vehicles) ? data.vehicles : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memuat kendaraan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startEdit(v: Vehicle) {
    setEditingId(v.id);
    setForm({
      plateNumber: v.plateNumber,
      model: v.model,
      year: v.year ? String(v.year) : "",
      color: v.color ?? "",
    });
    setNotice(null);
    setError(null);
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
        plateNumber: form.plateNumber,
        model: form.model,
        year: form.year,
        color: form.color,
      };
      const url = editingId ? `/api/customer/vehicles/${editingId}` : "/api/customer/vehicles";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal menyimpan kendaraan.");
      setNotice(editingId ? "Kendaraan berhasil diperbarui." : "Kendaraan berhasil ditambahkan.");
      setForm(emptyForm);
      setEditingId(null);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan kendaraan.");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(id: string) {
    const target = vehicles.find((v) => v.id === id);
    if (!confirm(`Hapus kendaraan ${target?.plateNumber ?? ""}?`)) return;
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/customer/vehicles/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal menghapus kendaraan.");
      setNotice("Kendaraan berhasil dihapus.");
      if (editingId === id) cancelEdit();
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal menghapus kendaraan.");
    }
  }

  return (
    <div className="grid gap-5 sm:gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className="rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
        <h2 className="text-base font-semibold text-white sm:text-lg">
          {editingId ? "Edit Kendaraan" : "Tambah Kendaraan"}
        </h2>
        <p className="mt-1 text-sm text-zinc-400">Data kendaraan dipakai saat membuat booking servis.</p>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="vehicle-plate" className="block text-sm font-medium text-zinc-300">
              Plat Nomor *
            </label>
            <input
              id="vehicle-plate"
              value={form.plateNumber}
              onChange={(e) => setForm({ ...form, plateNumber: e.target.value })}
              className={FIELD_CLASS}
              placeholder="Contoh: B 1234 TOY"
              required
              maxLength={20}
            />
          </div>
          <div>
            <label htmlFor="vehicle-model" className="block text-sm font-medium text-zinc-300">
              Model Toyota *
            </label>
            <input
              id="vehicle-model"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              className={FIELD_CLASS}
              placeholder="Contoh: Avanza, Innova, Fortuner"
              required
              maxLength={60}
            />
            <p className="mt-1 text-xs text-zinc-500">Brand otomatis diset ke Toyota.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="vehicle-year" className="block text-sm font-medium text-zinc-300">
                Tahun
              </label>
              <input
                id="vehicle-year"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value.replace(/[^0-9]/g, "") })}
                className={FIELD_CLASS}
                placeholder="2022"
                inputMode="numeric"
                maxLength={4}
              />
            </div>
            <div>
              <label htmlFor="vehicle-color" className="block text-sm font-medium text-zinc-300">
                Warna / Catatan
              </label>
              <input
                id="vehicle-color"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className={FIELD_CLASS}
                placeholder="Hitam"
                maxLength={40}
              />
            </div>
          </div>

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
              className="inline-flex items-center justify-center rounded-lg bg-[#EB0A1E] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#EB0A1E]/20 transition hover:bg-[#C80818] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Tambah Kendaraan"}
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
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white sm:text-lg">Daftar Kendaraan</h2>
            <p className="mt-1 text-sm text-zinc-400">Hanya kendaraan milik akun Anda yang ditampilkan.</p>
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
          <p className="mt-4 text-sm text-zinc-500">Memuat data kendaraan...</p>
        ) : vehicles.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/15 bg-[#0B0D10]/50 p-5 text-sm text-zinc-400">
            Belum ada kendaraan. Tambahkan kendaraan Toyota Anda terlebih dahulu sebelum membuat booking.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {vehicles.map((v) => (
              <div key={v.id} className="rounded-xl border border-white/10 bg-[#0B0D10]/50 p-4 transition hover:border-white/20">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      {v.brand} {v.model}
                    </p>
                    <p className="mt-1 text-sm text-zinc-200">{v.plateNumber}</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Tahun: {v.year ?? "-"} · Warna/Catatan: {v.color || "-"}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(v)}
                      className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDelete(v.id)}
                      className="rounded-md border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-200 transition hover:bg-red-500/20"
                    >
                      Hapus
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
