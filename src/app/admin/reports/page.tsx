import DashboardShell from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import AdminReportsClient from "./reports-client";

export default async function AdminReportsPage() {
  const user = await requireRole("ADMIN");
  return (
    <DashboardShell
      title="Laporan & Export CSV"
      subtitle="Rekap booking berdasarkan rentang tanggal dan status, lalu unduh data ke file CSV."
      user={user}
      nav={[
        { href: "/admin", label: "Ringkasan" },
        { href: "/admin/bookings", label: "Antrean Servis" },
        { href: "/admin/services", label: "Jenis Servis & Slot" },
        { href: "/admin/reports", label: "Laporan / CSV", active: true },
      ]}
    >
      <AdminReportsClient />
    </DashboardShell>
  );
}
