import { Suspense } from "react";
import LoginForm from "./login-form";

const BENEFITS = [
  {
    title: "Booking Terjadwal",
    description: "Pilih tanggal dan jenis servis dengan mudah tanpa antre lama.",
  },
  {
    title: "Pantau Status Real-time",
    description: "Cek progres pengerjaan dari menunggu hingga kendaraan siap diambil.",
  },
  {
    title: "Demo Tanpa API Eksternal",
    description: "Seluruh data berjalan aman di database lokal SQLite.",
  },
];

export default function LoginPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0B0D10] text-zinc-100 lg:grid lg:grid-cols-12">
      {/* Ambient red showroom glow */}
      <div className="ambient-red pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
      <div
        className="ambient-orb pointer-events-none absolute -top-24 right-[-6rem] -z-10 hidden h-96 w-96 rounded-full lg:block"
        aria-hidden="true"
      />

      <section className="hairline relative flex flex-col justify-between overflow-hidden border-b border-white/10 bg-[#14171D]/95 px-5 py-8 sm:px-8 sm:py-10 lg:col-span-5 lg:rounded-none lg:border-b-0 lg:border-r lg:px-12 lg:py-14">
        {/* Telemetry diagonal accents */}
        <div className="telemetry-lines pointer-events-none absolute inset-0" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#EB0A1E]/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#EB0A1E]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-px bg-gradient-to-b from-transparent via-[#EB0A1E]/50 to-transparent lg:block" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-1.5 w-full bg-gradient-to-r from-[#EB0A1E] via-[#EB0A1E]/60 to-transparent" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EB0A1E] text-sm font-black text-white shadow-lg shadow-[#EB0A1E]/40 ring-1 ring-white/20">
              T
            </div>
            <div>
              <p className="text-sm font-bold tracking-wider text-white">
                TOYOTA <span className="text-[#EB0A1E]">SERVICEQUEUE</span>
              </p>
              <p className="text-xs text-zinc-400">Portal Booking &amp; Antrean Bengkel</p>
            </div>
          </div>

          <div className="mt-8 lg:mt-16">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#EB0A1E]/35 bg-[#EB0A1E]/10 px-3 py-1 text-xs font-medium text-red-200 shadow-[0_0_24px_-10px_rgba(235,10,30,0.9)]">
              <span className="live-dot" aria-hidden="true" />
              Sistem Simulasi Lokal
            </span>
            <h1 className="mt-5 text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
              Servis lebih cepat, teratur, dan{" "}
              <span className="bg-gradient-to-r from-white via-red-100 to-[#EB0A1E] bg-clip-text text-transparent">
                transparan.
              </span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400">
              Akses dashboard customer atau admin untuk menjadwalkan servis berkala, memantau status
              antrean bengkel, dan mengelola data booking secara terpusat.
            </p>
          </div>

          <div className="mt-10 hidden space-y-4 lg:block">
            {BENEFITS.map((item) => (
              <div
                key={item.title}
                className="group flex items-start gap-3 rounded-xl border border-transparent p-2 -mx-2 transition hover:border-white/10 hover:bg-white/[0.03]"
              >
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#EB0A1E]/35 bg-[#EB0A1E]/10 text-[#EB0A1E] shadow-[0_0_18px_-8px_rgba(235,10,30,0.9)] transition group-hover:bg-[#EB0A1E] group-hover:text-white">
                  <svg
                    className="h-3.5 w-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="text-xs leading-relaxed text-zinc-400">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-10 hidden border-t border-white/10 pt-5 text-xs text-zinc-500 lg:block">
          &copy; {new Date().getFullYear()} Toyota ServiceQueue &bull; Prototipe Akademik Non-Komersial
        </div>
      </section>

      <section className="relative flex items-center justify-center px-5 py-8 sm:px-8 sm:py-10 lg:col-span-7 lg:px-10 lg:py-14">
        <div className="w-full max-w-4xl">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#EB0A1E]">
                <span className="h-px w-6 bg-gradient-to-r from-[#EB0A1E] to-transparent" aria-hidden="true" />
                Portal Login
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">Masuk ke Akun</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Gunakan kredensial atau pilih salah satu akun demo di bawah untuk mulai.
              </p>
            </div>
          </div>

          <Suspense
            fallback={
              <div className="hairline sheen rounded-2xl border border-white/10 bg-[#14171D] p-8 text-center text-sm text-zinc-400 shadow-xl shadow-black/30">
                Memuat form login...
              </div>
            }
          >
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
