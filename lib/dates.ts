/**
 * Date helpers pinned to Asia/Dhaka (UTC+6, no DST).
 *
 * The raw export has naive timestamps, so we parse them as Dhaka wall
 * time. All grouping (day, hour, weekday) is computed in Dhaka time by
 * shifting epoch ms by +6h and reading UTC fields — this keeps results
 * identical on any server timezone (Vercel runs UTC).
 */

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Parse a naive ISO timestamp ("2026-11-20T08:30:00") as Dhaka wall time. */
export function parseDhakaTimestamp(value: string): number {
  const d = new Date(value.endsWith("Z") || /[+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}+06:00`);
  return d.getTime();
}

/** Epoch ms for the start (00:00 Dhaka) of a "YYYY-MM-DD" day key. */
export function dhakaDayStartMs(dayKey: string): number {
  const [y, m, d] = dayKey.split("-").map(Number);
  return Date.UTC(y, m - 1, d) - DHAKA_OFFSET_MS;
}

function dhakaDate(ms: number): Date {
  return new Date(ms + DHAKA_OFFSET_MS);
}

/** "2026-12-19" in Dhaka time for an epoch-ms instant. */
export function dhakaDayKey(ms: number): string {
  const d = dhakaDate(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Hour of day 0–23 in Dhaka time. */
export function dhakaHour(ms: number): number {
  return dhakaDate(ms).getUTCHours();
}

/** Weekday 0=Monday … 6=Sunday in Dhaka time. */
export function dhakaWeekdayMonFirst(ms: number): number {
  const day = dhakaDate(ms).getUTCDay(); // 0=Sunday
  return (day + 6) % 7;
}

/** Add (or subtract) whole days to a "YYYY-MM-DD" key. */
export function addDays(dayKey: string, days: number): string {
  return dhakaDayKey(dhakaDayStartMs(dayKey) + days * DAY_MS);
}

/** Inclusive number of days between two day keys. */
export function inclusiveDays(fromKey: string, toKey: string): number {
  return Math.round((dhakaDayStartMs(toKey) - dhakaDayStartMs(fromKey)) / DAY_MS) + 1;
}

export { DAY_MS, DHAKA_OFFSET_MS };
