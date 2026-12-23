"use client";

import { useEffect, useState } from "react";

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  booking?: { id: string; bookingCode: string; status: string } | null;
};

function fmtDateTime(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function NotificationsClient() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/customer/notifications", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal memuat notifikasi.");
      setItems(Array.isArray(data.notifications) ? data.notifications : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memuat notifikasi.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function markRead(ids?: string[]) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/customer/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ids ? { ids } : { markAll: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal memperbarui notifikasi.");
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memperbarui notifikasi.");
    } finally {
      setSaving(false);
    }
  }

  const unreadCount = items.filter((n) => !n.isRead).length;

  return (
    <section className="rounded-2xl border border-white/10 bg-[#14171D] p-4 shadow-xl shadow-black/20 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-white sm:text-lg">Notifikasi In-App</h2>
          <p className="mt-1 text-sm text-zinc-400">Update status booking dan aktivitas akun Anda.</p>
          <p className="mt-2 text-xs text-zinc-500">
            Belum dibaca: <span className="font-semibold text-zinc-200">{unreadCount}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10 disabled:opacity-60"
          >
            Muat ulang
          </button>
          <button
            type="button"
            onClick={() => void markRead()}
            disabled={saving || unreadCount === 0}
            className="rounded-lg bg-[#EB0A1E] px-3 py-2 text-xs font-semibold text-white shadow-lg shadow-[#EB0A1E]/20 transition hover:bg-[#C80818] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Tandai semua dibaca
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-lg border border-red-500/40 bg-red-950/50 px-3.5 py-2.5 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <p className="mt-4 text-sm text-zinc-500">Memuat notifikasi...</p>
      ) : items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-white/15 bg-[#0B0D10]/50 p-5 text-sm text-zinc-400">
          Belum ada notifikasi.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`rounded-xl border p-4 transition ${
                n.isRead
                  ? "border-white/10 bg-[#0B0D10]/50"
                  : "border-[#EB0A1E]/40 bg-[#EB0A1E]/10"
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-white">{n.title}</p>
                    {!n.isRead && (
                      <span className="rounded-full border border-[#EB0A1E]/40 bg-[#EB0A1E]/15 px-2 py-0.5 text-[10px] font-semibold text-red-200">
                        BARU
                      </span>
                    )}
                    {n.booking?.bookingCode && (
                      <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                        {n.booking.bookingCode}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-300">{n.message}</p>
                  <p className="mt-2 text-xs text-zinc-500">{fmtDateTime(n.createdAt)}</p>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => void markRead([n.id])}
                    disabled={saving}
                    className="self-start rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10 disabled:opacity-60"
                  >
                    Tandai dibaca
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
