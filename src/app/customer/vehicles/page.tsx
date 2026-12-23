import DashboardShell from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import VehiclesClient from "./vehicles-client";

export default async function CustomerVehiclesPage() {
  const user = await requireRole("CUSTOMER");
  return (
    <DashboardShell
      title="Kendaraan Saya"
      subtitle="Tambah, ubah, dan hapus kendaraan Toyota milik Anda untuk keperluan booking servis."
      user={user}
      nav={[
        { href: "/customer", label: "Ringkasan" },
        { href: "/customer/vehicles", label: "Kendaraan Saya", active: true },
        { href: "/customer/bookings", label: "Booking Servis" },
        { href: "/customer/notifications", label: "Notifikasi" },
      ]}
    >
      <VehiclesClient />
    </DashboardShell>
  );
}
