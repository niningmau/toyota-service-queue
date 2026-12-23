"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@toyota.test", password: "admin123", role: "ADMIN" },
  { label: "Customer (Budi)", email: "budi@customer.test", password: "customer123", role: "CUSTOMER" },
  { label: "Customer (Sari)", email: "sari@customer.test", password: "customer123", role: "CUSTOMER" },
] as const;

const INPUT_CLASS =
  "mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0D10] px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition focus:border-[#EB0A1E] focus:ring-2 focus:ring-[#EB0A1E]/30";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeDemo, setActiveDemo] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Login gagal.");
        return;
      }
      const role = data?.user?.role as string | undefined;
      const fallback = role === "ADMIN" ? "/admin" : "/customer";
      // Only follow `next` when it matches role area (middleware also enforces)
      const safeNext =
        nextPath &&
        ((role === "ADMIN" && nextPath.startsWith("/admin")) ||
          (role === "CUSTOMER" && nextPath.startsWith("/customer")))
          ? nextPath
          : fallback;
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demo: (typeof DEMO_ACCOUNTS)[number]) {
    setEmail(demo.email);
    setPassword(demo.password);
    setError(null);
    setActiveDemo(demo.email);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6">
      <section className="hairline sheen relative rounded-2xl border border-white/10 bg-[#14171D] p-5 shadow-xl shadow-black/30 sm:p-6">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#EB0A1E]/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex items-center gap-2">
          <span className="live-dot" aria-hidden="true" />
          <h3 className="text-lg font-semibold text-white sm:text-xl">Masuk</h3>
        </div>
        <p className="relative mt-1 text-sm text-zinc-400">
          Gunakan akun demo yang sudah di-seed untuk pengujian.
        </p>

        <form onSubmit={onSubmit} className="relative mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-zinc-200">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={INPUT_CLASS}
              placeholder="nama@contoh.test"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-zinc-200">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={INPUT_CLASS}
              placeholder="Masukkan password"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-950/50 px-3.5 py-2.5 text-sm text-red-200"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#EB0A1E] to-[#C80818] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#EB0A1E]/25 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#EB0A1E]/35 focus:outline-none focus:ring-2 focus:ring-[#EB0A1E]/50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Memproses..." : "Login"}
          </button>
        </form>

        <p className="relative mt-4 text-xs leading-relaxed text-zinc-500">
          Catatan: autentikasi ini lokal/demo (tanpa layanan eksternal). Jangan gunakan untuk data
          produksi.
        </p>
      </section>

      <section className="hairline relative rounded-2xl border border-white/10 bg-[#14171D] p-5 shadow-xl shadow-black/30 sm:p-6">
        <div
          className="pointer-events-none absolute -left-12 bottom-0 h-36 w-36 rounded-full bg-[#EB0A1E]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-white">Akun Demo</h3>
            <p className="mt-1 text-sm text-zinc-400">Klik salah satu akun untuk mengisi form.</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#EB0A1E]/35 bg-[#EB0A1E]/10 px-2.5 py-1 text-[11px] font-semibold text-red-200">
            <span className="live-dot live-dot-soft scale-75" aria-hidden="true" />
            Aktif
          </span>
        </div>

        <div className="relative mt-4 space-y-2.5">
          {DEMO_ACCOUNTS.map((demo) => {
            const selected = activeDemo === demo.email;
            return (
              <button
                key={demo.email}
                type="button"
                onClick={() => fillDemo(demo)}
                aria-pressed={selected}
                className={`tile-lift group w-full rounded-xl border p-3.5 text-left sm:p-4 ${
                  selected
                    ? "border-[#EB0A1E]/70 bg-[#EB0A1E]/10 shadow-[0_0_0_1px_rgba(235,10,30,0.25),0_18px_34px_-22px_rgba(235,10,30,0.65)]"
                    : "border-white/10 bg-[#0B0D10]/70 hover:border-[#EB0A1E]/50 hover:bg-[#0B0D10]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 truncate text-sm font-semibold text-white">
                      {demo.label}
                      {selected && <span className="live-dot scale-75" aria-hidden="true" />}
                    </p>
                    <p className="mt-1 truncate text-sm text-zinc-300 tabular-nums">{demo.email}</p>
                    <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                      Password: {demo.password}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-bold tracking-wide ${
                      demo.role === "ADMIN"
                        ? "bg-[#EB0A1E] text-white shadow-md shadow-[#EB0A1E]/30"
                        : "border border-white/15 bg-white/5 text-zinc-200"
                    }`}
                  >
                    {demo.role}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
