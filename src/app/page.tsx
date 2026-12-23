import Link from "next/link";
import type { CSSProperties } from "react";
import SpotlightCard from "@/components/spotlight-card";

const floatStyle = (duration: string, delay: string): CSSProperties => ({
  ["--float-dur" as string]: duration,
  ["--float-delay" as string]: delay,
});

const FEATURES = [
  {
    title: "Booking Terjadwal",
    description:
      "Pilih jenis servis, tanggal, dan slot jam yang tersedia. Kapasitas tiap slot divalidasi otomatis agar bengkel tidak kelebihan beban.",
    tag: "Jadwal & Slot",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="h-5 w-5">
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M8 3v4M16 3v4M3 10h18" strokeLinecap="round" />
        <path d="M8 14h3M8 17h6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Antrean Real-time",
    description:
      "Pantau progres kendaraan dari menunggu konfirmasi, dikerjakan, hingga siap diambil lengkap dengan penempatan stall dan mekanik.",
    tag: "Status & Timeline",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="h-5 w-5">
        <path d="M4 18V9M10 18V5M16 18v-7M22 18H2" strokeLinecap="round" />
        <circle cx="16" cy="8" r="2" />
      </svg>
    ),
  },
  {
    title: "Laporan & Kapasitas",
    description:
      "Rekap booking per rentang tanggal, distribusi status, dan export CSV untuk evaluasi operasional bengkel dalam hitungan detik.",
    tag: "Laporan CSV",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="h-5 w-5">
        <path d="M12 3l8 4v5c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V7l8-4z" strokeLinejoin="round" />
        <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0B0D10] text-zinc-100 selection:bg-[#EB0A1E]/35">
      {/* ---------- Ambient backdrop ---------- */}
      <div
        className="pointer-events-none absolute -top-56 left-1/2 z-0 h-[42rem] w-[42rem] -ml-[21rem] rounded-full landing-breathe"
        style={{
          background:
            "radial-gradient(circle, rgba(235,10,30,0.30) 0%, rgba(235,10,30,0.10) 42%, transparent 70%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -left-40 bottom-[-10rem] z-0 h-[26rem] w-[26rem] rounded-full landing-breathe [animation-delay:-4s]"
        style={{
          background:
            "radial-gradient(circle, rgba(235,10,30,0.18) 0%, rgba(235,10,30,0.05) 46%, transparent 72%)",
        }}
        aria-hidden="true"
      />
      <div className="telemetry-grid pointer-events-none absolute inset-0 z-0" aria-hidden="true" />
      <div className="telemetry-lines pointer-events-none absolute inset-x-0 top-0 z-0 h-[38rem] opacity-70" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-px bg-gradient-to-r from-transparent via-[#EB0A1E]/60 to-transparent"
        aria-hidden="true"
      />

      {/* ---------- Header ---------- */}
      <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link href="/" className="group flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EB0A1E] text-sm font-black text-white shadow-lg shadow-[#EB0A1E]/40 ring-1 ring-white/20 transition group-hover:-translate-y-0.5">
            T
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold tracking-wide text-white">
              TOYOTA <span className="text-[#EB0A1E]">SERVICEQUEUE</span>
            </span>
            <span className="block truncate text-[11px] text-zinc-500">Portal Booking &amp; Antrean Bengkel</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-zinc-400 md:flex" aria-label="Navigasi utama">
          <a href="#keunggulan" className="transition hover:text-white">Keunggulan</a>
          <a href="#alur" className="transition hover:text-white">Alur Servis</a>
        </nav>

        <Link
          href="/login"
          className="hover-float sheen-hover inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:border-[#EB0A1E]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EB0A1E]/50"
        >
          Masuk
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="h-3.5 w-3.5">
            <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-8 sm:px-8 sm:pt-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-6 lg:pb-24 lg:pt-16">
        <div className="min-w-0">
          <span className="float-pill hairline inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#14171D]/85 px-3 py-1 text-xs font-medium text-zinc-200 shadow-[0_12px_32px_-16px_rgba(0,0,0,0.95),0_8px_26px_-18px_rgba(235,10,30,0.65)] backdrop-blur">
            <span className="live-dot" aria-hidden="true" />
            Prototipe Akademik · Simulasi Lokal
          </span>

          <h1 className="mt-5 text-3xl font-bold leading-[1.1] tracking-tight text-white sm:text-4xl lg:text-5xl">
            Antrean servis, serapi{" "}
            <span className="bg-gradient-to-r from-white via-red-100 to-[#EB0A1E] bg-clip-text text-transparent">
              showroom premium.
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            Platform booking dan antrean bengkel Toyota yang tertata: jadwal jelas, status transparan,
            dan kapasitas stall terkendali — dalam satu dashboard gelap yang fokus pada kendaraan Anda.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/login"
              className="hover-float sheen-hover inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#EB0A1E] to-[#C80818] px-5 py-3 text-sm font-semibold text-white shadow-[0_18px_40px_-16px_rgba(235,10,30,0.75)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EB0A1E]/60"
            >
              Masuk ke Portal
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="h-4 w-4">
                <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
            <a
              href="#keunggulan"
              className="hover-float sheen-hover inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-zinc-200 hover:border-[#EB0A1E]/50 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EB0A1E]/50"
            >
              Jelajahi Fitur
            </a>
          </div>

          <div className="spec-dock glass-card hairline mt-7 inline-flex w-full max-w-md items-stretch gap-0.5 rounded-2xl border border-white/10 p-1.5 shadow-[0_18px_45px_-24px_rgba(0,0,0,0.95)] sm:w-auto">
            {[
              { label: "Layanan", value: "3 jenis" },
              { label: "Stall", value: "5 siap" },
              { label: "Laporan", value: "Export CSV" },
            ].map((item, i) => (
              <div
                key={item.label}
                className={`spec-item flex flex-1 flex-col items-center justify-center rounded-xl px-2 py-2 text-center sm:min-w-[102px] sm:px-3 ${
                  i > 0 ? "border-l border-white/10" : ""
                }`}
              >
                <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  <span className="h-1 w-1 rounded-full bg-[#EB0A1E]" aria-hidden="true" />
                  {item.label}
                </span>
                <span className="mt-0.5 text-xs font-semibold text-zinc-100 sm:text-[13px]">
                  {item.value}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-6 text-xs text-zinc-500">
            Akun demo admin: <span className="font-medium text-zinc-300 tabular-nums">admin@toyota.test</span>{" "}
            / <span className="font-medium text-zinc-300 tabular-nums">admin123</span>
          </p>
        </div>

        {/* ---------- Floating metric cards stage ---------- */}
        <div className="relative mx-auto w-full max-w-xl lg:mx-0 lg:h-[460px] lg:max-w-none">
          {/* Decorative orbit rings (desktop only) */}
          <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
            <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.06]" />
            <div className="absolute left-1/2 top-1/2 h-[21rem] w-[21rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#EB0A1E]/20" />
            <div className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EB0A1E]/15 blur-3xl" />
            <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#EB0A1E] shadow-[0_0_24px_6px_rgba(235,10,30,0.55)]" />
          </div>

          <div className="relative z-10 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:static lg:block">
            {/* Card 1 — Antrean Aktif */}
            <div
              className="float-card lg:absolute lg:left-0 lg:top-2 lg:w-[252px]"
              style={floatStyle("6.4s", "0s")}
            >
              <SpotlightCard className="glass-card hairline sheen-hover hover-float relative rounded-2xl border border-white/10 p-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.95)]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
                    Antrean Aktif
                  </p>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EB0A1E]/40 bg-[#EB0A1E]/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-red-200">
                    <span className="live-dot scale-75" aria-hidden="true" />
                    LIVE
                  </span>
                </div>
                <p className="mt-3 flex items-end gap-2 text-3xl font-bold tracking-tight text-white tabular-nums">
                  04
                  <span className="pb-1 text-xs font-medium text-zinc-400">kendaraan</span>
                </p>
                <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-1.5 flex-1 rounded-full bg-[#EB0A1E] shadow-[0_0_12px_rgba(235,10,30,0.6)]" />
                  <span className="h-1.5 flex-1 rounded-full bg-[#EB0A1E] shadow-[0_0_12px_rgba(235,10,30,0.6)]" />
                  <span className="h-1.5 flex-1 rounded-full bg-[#EB0A1E]/80" />
                  <span className="h-1.5 flex-1 rounded-full bg-white/10" />
                  <span className="h-1.5 flex-1 rounded-full bg-white/10" />
                </div>
                <p className="mt-2.5 text-xs text-zinc-500">3 stall terisi · 1 menunggu konfirmasi</p>
              </SpotlightCard>
            </div>

            {/* Card 2 — Estimasi Tunggu */}
            <div
              className="float-card lg:absolute lg:right-0 lg:top-[9.5rem] lg:w-[236px]"
              style={floatStyle("7.6s", "-2.4s")}
            >
              <SpotlightCard className="glass-card hairline sheen-hover hover-float relative rounded-2xl border border-white/10 p-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.95)]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
                    Estimasi Tunggu
                  </p>
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#EB0A1E]">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="h-3.5 w-3.5">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </div>
                <p className="mt-3 flex items-end gap-2 text-3xl font-bold tracking-tight text-white tabular-nums">
                  ± 25
                  <span className="pb-1 text-xs font-medium text-zinc-400">menit</span>
                </p>
                <div className="mt-3 flex h-7 items-end gap-1" aria-hidden="true">
                  {[35, 55, 42, 78, 60, 90, 48].map((h, i) => (
                    <span
                      key={i}
                      className={`flex-1 rounded-t-sm ${i === 5 ? "bg-[#EB0A1E]" : "bg-white/10"}`}
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
                <p className="mt-2.5 text-xs text-zinc-500">Slot 15:00 masih tersedia</p>
              </SpotlightCard>
            </div>

            {/* Card 3 — Bay Servis Siap */}
            <div
              className="float-card sm:col-span-2 md:col-span-1 lg:absolute lg:bottom-3 lg:left-10 lg:w-[244px]"
              style={floatStyle("8.4s", "-4.6s")}
            >
              <SpotlightCard className="glass-card hairline sheen-hover hover-float relative rounded-2xl border border-white/10 p-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.95)]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
                    Bay Servis Siap
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-300">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true" className="h-3 w-3">
                      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    SIAP
                  </span>
                </div>
                <p className="mt-3 flex items-end gap-2 text-3xl font-bold tracking-tight text-white tabular-nums">
                  03
                  <span className="pb-1 text-xs font-medium text-zinc-400">dari 06 bay</span>
                </p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                  <span className="block h-full w-1/2 rounded-full bg-gradient-to-r from-[#EB0A1E] to-[#EB0A1E]/40" />
                </div>
                <p className="mt-2.5 text-xs text-zinc-500">Stall 1–3 siap menerima kendaraan</p>
              </SpotlightCard>
            </div>

            {/* Queue snippet — desktop only, very slow float (max 6px / 9.5s) */}
            <div className="float-slow hidden lg:absolute lg:bottom-0 lg:right-0 lg:block lg:w-[218px]">
              <SpotlightCard className="glass-card hairline sheen-hover hover-float relative rounded-2xl border border-white/10 p-3 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.95)]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
                    Cuplikan Antrean
                  </p>
                  <span className="inline-flex items-center gap-1 text-[9px] font-bold tracking-wider text-red-300">
                    <span className="live-dot live-dot-soft scale-[0.6]" aria-hidden="true" />
                    LIVE
                  </span>
                </div>
                <div className="mt-2 space-y-1.5">
                  {[
                    { code: "TSQ-0004", service: "Ganti Oli", time: "15:00", tone: "bg-[#EB0A1E] shadow-[0_0_8px_rgba(235,10,30,0.7)]" },
                    { code: "TSQ-0003", service: "Servis AC", time: "13:00", tone: "bg-amber-400" },
                    { code: "TSQ-0002", service: "Tune Up", time: "11:00", tone: "bg-emerald-400" },
                  ].map((row) => (
                    <div
                      key={row.code}
                      className="flex items-center gap-2 rounded-lg border border-white/5 bg-[#0B0D10]/55 px-2 py-1.5"
                    >
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${row.tone}`} aria-hidden="true" />
                      <span className="truncate text-[10px] font-semibold text-zinc-200 tabular-nums">
                        {row.code}
                      </span>
                      <span className="truncate text-[10px] text-zinc-500">{row.service}</span>
                      <span className="ml-auto shrink-0 text-[10px] text-zinc-400 tabular-nums">
                        {row.time}
                      </span>
                    </div>
                  ))}
                </div>
              </SpotlightCard>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section id="keunggulan" className="relative z-10 mx-auto max-w-6xl scroll-mt-6 px-5 pb-16 sm:px-8 lg:pb-20">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#EB0A1E]">
              <span className="h-px w-6 bg-gradient-to-r from-[#EB0A1E] to-transparent" aria-hidden="true" />
              Kenapa ServiceQueue
            </p>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
              Operasional bengkel dalam satu tampilan.
            </h2>
          </div>
          <p className="max-w-md text-sm text-zinc-400">
            Ringan, gelap, dan fokus — dibangun untuk alur kerja nyata di meja service advisor.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <SpotlightCard
              key={feature.title}
              className="glass-card hairline sheen-hover hover-float relative rounded-2xl border border-white/10 p-5 shadow-[0_20px_50px_-26px_rgba(0,0,0,0.95)]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EB0A1E]/30 bg-[#EB0A1E]/10 text-[#EB0A1E]">
                  {feature.icon}
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  {feature.tag}
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{feature.description}</p>
            </SpotlightCard>
          ))}
        </div>
      </section>

      {/* ---------- Alur ---------- */}
      <section id="alur" className="relative z-10 mx-auto max-w-6xl scroll-mt-6 px-5 pb-16 sm:px-8 lg:pb-20">
        <div className="glass-card hairline relative overflow-hidden rounded-3xl border border-white/10 p-6 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.95)] sm:p-8">
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#EB0A1E]/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#EB0A1E]">Alur Servis</p>
              <h2 className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
                Empat langkah, tanpa antre tanpa kepastian.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Customer booking, admin mengonfirmasi dan menempatkan stall serta mekanik, lalu status
                diperbarui hingga kendaraan siap diambil.
              </p>
            </div>

            <ol className="grid flex-1 gap-3 sm:grid-cols-2 lg:max-w-xl">
              {[
                ["01", "Booking slot", "Pilih layanan, tanggal, dan jam."],
                ["02", "Konfirmasi admin", "Kapasitas slot & antrean dicek."],
                ["03", "Dikerjakan", "Stall dan mekanik ditetapkan."],
                ["04", "Siap diambil", "Notifikasi status terkirim."],
              ].map(([num, title, desc]) => (
                <li
                  key={num}
                  className="tile-lift rounded-xl border border-white/10 bg-[#0B0D10]/60 p-3.5 hover:border-[#EB0A1E]/35"
                >
                  <p className="text-[11px] font-bold tracking-widest text-[#EB0A1E] tabular-nums">{num}</p>
                  <p className="mt-1 text-sm font-semibold text-white">{title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-500">{desc}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="relative mt-7 flex flex-col items-stretch gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-zinc-400">Siap mencoba alur lengkapnya?</p>
            <Link
              href="/login"
              className="hover-float sheen-hover inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#EB0A1E] to-[#C80818] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_16px_36px_-16px_rgba(235,10,30,0.8)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EB0A1E]/60"
            >
              Buka Portal Login
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="h-4 w-4">
                <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="relative z-10 border-t border-white/10 bg-[#0B0D10]/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>&copy; {new Date().getFullYear()} Toyota ServiceQueue · Prototipe Akademik Non-Komersial</p>
          <p className="flex items-center gap-2">
            <span className="live-dot live-dot-soft scale-75" aria-hidden="true" />
            Sistem Simulasi Lokal
          </p>
        </div>
      </footer>
    </main>
  );
}
