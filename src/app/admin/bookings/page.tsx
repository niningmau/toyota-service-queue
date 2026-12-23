import DashboardShell from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import AdminBookingsClient from "./bookings-client";

export default async function AdminBookingsPage() {
  const user = await requireRole("ADMIN");
  return (
    <DashboardShell
      title="Antrean Servis"
      subtitle="Filter antrean, tambah antrean baru, ubah status servis, serta atur penempatan stall dan mekanik."
      user={user}
      nav={[
        { href: "/admin", label: "Ringkasan" },
        { href: "/admin/bookings", label: "Antrean Servis", active: true },
        { href: "/admin/services", label: "Jenis Servis & Slot" },
        { href: "/admin/reports", label: "Laporan / CSV" },
      ]}
    >
      <AdminBookingsClient />
    </DashboardShell>
  );
}
