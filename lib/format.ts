/** Display formatting. Money is BDT; compact form for KPI tiles, full in tables. */

const integerFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const numberFmt = new Intl.NumberFormat("en-US");

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dayMonthFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "numeric",
  month: "short",
});

const timeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** ৳4,884,231 — for tables and detail rows. Manual prefix: Intl's BDT
 *  output uses a non-breaking space, which defeats a naive replace. */
export function formatBdt(value: number): string {
  return `৳${integerFmt.format(value)}`;
}

/** ৳4.88M / ৳950k — for KPI tiles. */
export function formatBdtCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `৳${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `৳${Math.round(value / 1_000)}k`;
  return `৳${Math.round(value)}`;
}

/** 159,202 */
export function formatNumber(value: number): string {
  return numberFmt.format(Math.round(value));
}

/** 159k / 1.2M (kWh) */
export function formatKwhCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 10_000) return `${Math.round(value / 1_000)}k`;
  return formatNumber(value);
}

/** "+4.2%" / "−1.0%" (sign always shown; minus is a real minus sign). */
export function formatDeltaPct(ratio: number): string {
  const pct = ratio * 100;
  const sign = pct > 0 ? "+" : pct < 0 ? "−" : "";
  return `${sign}${Math.abs(pct).toFixed(1)}%`;
}

/** 19 Dec 2026 */
export function formatDate(ms: number): string {
  return dateFmt.format(new Date(ms));
}

/** 19 Dec */
export function formatDayMonth(ms: number): string {
  return dayMonthFmt.format(new Date(ms));
}

/** 08:30 (Dhaka) */
export function formatTime(ms: number): string {
  return timeFmt.format(new Date(ms));
}

/** 42m / 1h 20m */
export function formatDuration(minutes: number): string {
  const m = Math.round(minutes);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest === 0 ? `${h}h` : `${h}h ${rest}m`;
}

/** "2026-12-19" → "19 Dec 2026" (input is a Dhaka day key). */
export function formatDayKey(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  return dateFmt.format(new Date(Date.UTC(y, m - 1, d) - 6 * 3600 * 1000));
}
