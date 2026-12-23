import Link from "next/link";
import LogoutButton from "./logout-button";

type Props = {
  title: string;
  subtitle?: string;
  user: { name: string; email: string; role: "ADMIN" | "CUSTOMER" };
  nav: Array<{ href: string; label: string; active?: boolean; note?: string }>;
  children: React.ReactNode;
};

export default function DashboardShell({ title, subtitle, user, nav, children }: Props) {
  const isAdmin = user.role === "ADMIN";

  return (
    <div className="min-h-screen bg-[#0B0D10] text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0D10]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:flex-nowrap">
          <Link href={isAdmin ? "/admin" : "/customer"} className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EB0A1E] text-sm font-black text-white shadow-lg shadow-[#EB0A1E]/25">
              T
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-wide text-white">
                TOYOTA <span className="text-[#EB0A1E]">SERVICEQUEUE</span>
              </p>
              <p className="truncate text-[11px] text-zinc-500">Portal Booking &amp; Antrean Bengkel</p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="max-w-[170px] truncate text-sm font-medium text-zinc-100">{user.name}</p>
              <p className="max-w-[170px] truncate text-[11px] text-zinc-500">{user.email}</p>
            </div>
            <span
              className={`rounded-md px-2 py-1 text-[10px] font-bold tracking-wide ${
                isAdmin
                  ? "bg-[#EB0A1E] text-white"
                  : "border border-white/15 bg-white/5 text-zinc-200"
              }`}
            >
              {user.role}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 sm:py-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6">
        <aside className="h-fit rounded-2xl border border-white/10 bg-[#14171D] p-3 lg:sticky lg:top-20">
          <p className="hidden px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500 lg:block">
            Menu
          </p>
          <nav className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition lg:w-full ${
                  item.active
                    ? "bg-[#EB0A1E] font-semibold text-white shadow-lg shadow-[#EB0A1E]/20"
                    : "text-zinc-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="whitespace-nowrap">{item.label}</span>
                {item.note && (
                  <span className={`text-[10px] ${item.active ? "text-white/80" : "text-zinc-500"}`}>
                    {item.note}
                  </span>
                )}
              </Link>
            ))}
          </nav>
          <div className="mt-4 hidden rounded-xl border border-white/5 bg-[#0B0D10]/70 p-3 text-xs leading-relaxed text-zinc-400 lg:block">
            <p className="flex items-center gap-2 font-semibold text-zinc-200">
              <span className="h-1.5 w-1.5 rounded-full bg-[#EB0A1E]" />
              {isAdmin ? "Mode Admin" : "Mode Customer"}
            </p>
            <p className="mt-1.5">
              {isAdmin
                ? "Kelola antrean servis, penempatan stall & mekanik, jenis servis, dan laporan."
                : "Pantau booking servis, kendaraan, dan notifikasi status Anda."}
            </p>
          </div>
        </aside>

        <main className="min-w-0 space-y-5 sm:space-y-6">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#14171D] p-5 sm:p-6">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#EB0A1E]/15 blur-3xl" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#EB0A1E] via-[#EB0A1E]/40 to-transparent" />
            <p className="relative text-[11px] font-semibold uppercase tracking-[0.2em] text-[#EB0A1E]">
              Dashboard
            </p>
            <h1 className="relative mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl">{title}</h1>
            {subtitle && (
              <p className="relative mt-2 max-w-3xl text-sm leading-relaxed text-zinc-400">{subtitle}</p>
            )}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
