export function normalizeDateOnly(dateStr: string) {
  // Expect YYYY-MM-DD
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!m) return null;
  const [_, y, mo, d] = m;
  const dt = new Date(Number(y), Number(mo) - 1, Number(d), 0, 0, 0, 0); // local midnight
  if (dt.getFullYear() !== Number(y) || dt.getMonth() !== Number(mo) - 1 || dt.getDate() !== Number(d)) return null;
  return dt;
}

export function dayRange(dateStr: string) {
  const start = normalizeDateOnly(dateStr);
  if (!start) return null;
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

export function isPastDate(dateStr: string) {
  const d = normalizeDateOnly(dateStr);
  if (!d) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d < today;
}

export function formatDateID(dateStrOrDate: string | Date) {
  const d = typeof dateStrOrDate === "string" ? new Date(dateStrOrDate) : dateStrOrDate;
  if (Number.isNaN(d.getTime())) return String(dateStrOrDate);
  return d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function makeBookingCode() {
  const now = new Date();
  const y = now.getFullYear();
  const rand = Math.random().toString(36).toUpperCase().slice(2, 6);
  const t = String(now.getTime()).slice(-4);
  return `TSQ-${y}-${t}${rand}`;
}
