import DashboardShell from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import NotificationsClient from "./notifications-client";

export default async function CustomerNotificationsPage() {
  const user = await requireRole("CUSTOMER");
  return (
    <DashboardShell
      title="Notifikasi"
      subtitle="Lihat notifikasi in-app terkait booking servis Anda dan tandai sebagai sudah dibaca."
      user={user}
      nav={[
        { href: "/customer", label: "Ringkasan" },
        { href: "/customer/vehicles", label: "Kendaraan Saya" },
        { href: "/customer/bookings", label: "Booking Servis" },
        { href: "/customer/notifications", label: "Notifikasi", active: true },
      ]}
    >
      <NotificationsClient />
    </DashboardShell>
  );
}
