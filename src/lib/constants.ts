export const BOOKING_STATUS_LABEL: Record<string, string> = {
  MENUNGGU_KONFIRMASI: "Menunggu Konfirmasi",
  TERKONFIRMASI: "Terkonfirmasi",
  SEDANG_DIKERJAKAN: "Sedang Dikerjakan",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
};

export const BOOKING_STATUS_FLOW = [
  "MENUNGGU_KONFIRMASI",
  "TERKONFIRMASI",
  "SEDANG_DIKERJAKAN",
  "SELESAI",
] as const;

export const DEMO_SLOTS = ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00"] as const;

// Kapasitas bengkel untuk penempatan antrean (dipakai halaman Antrean Servis).
export const STALL_OPTIONS = ["Stall 1", "Stall 2", "Stall 3", "Stall 4", "Stall 5", "Stall 6"] as const;

export const MECHANIC_OPTIONS = [
  "Andi Pratama",
  "Budi Hartono",
  "Citra Lestari",
  "Dedi Kurniawan",
  "Eko Saputra",
] as const;

export type StallOption = (typeof STALL_OPTIONS)[number];
export type MechanicOption = (typeof MECHANIC_OPTIONS)[number];
