import DashboardShell from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import AdminServicesClient from "./services-client";

export default async function AdminServicesPage() {
  const user = await requireRole("ADMIN");
  return (
    <DashboardShell
      title="Jenis Servis & Kapasitas Slot"
      subtitle="Kelola paket servis bengkel beserta durasi, harga dummy, dan kapasitas slot per jam."
      user={user}
      nav={[
        { href: "/admin", label: "Ringkasan" },
        { href: "/admin/bookings", label: "Antrean Servis" },
        { href: "/admin/services", label: "Jenis Servis & Slot", active: true },
        { href: "/admin/reports", label: "Laporan / CSV" },
      ]}
    >
      <AdminServicesClient />
    </DashboardShell>
  );
}
