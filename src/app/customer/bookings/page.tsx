import DashboardShell from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import BookingsClient from "./bookings-client";

export default async function CustomerBookingsPage() {
  const user = await requireRole("CUSTOMER");
  return (
    <DashboardShell
      title="Booking Servis"
      subtitle="Buat booking servis baru, cek ketersediaan slot, dan pantau timeline status booking Anda."
      user={user}
      nav={[
        { href: "/customer", label: "Ringkasan" },
        { href: "/customer/vehicles", label: "Kendaraan Saya" },
        { href: "/customer/bookings", label: "Booking Servis", active: true },
        { href: "/customer/notifications", label: "Notifikasi" },
      ]}
    >
      <BookingsClient />
    </DashboardShell>
  );
}
