import { addDays, dhakaDayKey, inclusiveDays } from "@/lib/dates";
import type { Filters } from "@/lib/filters";
import type { NormalizedData, Session } from "@/lib/data/types";
import { sessionsInScope, stationIdSet, stationsInScope } from "./scope";

export interface PeriodTotals {
  sessions: number;
  energyKwh: number;
  revenueBdt: number;
  avgRevenuePerSession: number;
  /** Mean duration over sessions with a real duration. */
  avgDurationMinutes: number;
}

export interface PeriodComparison {
  current: PeriodTotals;
  previous: PeriodTotals;
  /** Ratio deltas ((cur-prev)/prev); null when there is no previous data. */
  delta: { sessions: number | null; energyKwh: number | null; revenueBdt: number | null; avgRevenuePerSession: number | null };
}

function totals(sessions: Session[]): PeriodTotals {
  const withDuration = sessions.filter((s) => !s.zeroDuration);
  const energyKwh = sessions.reduce((sum, s) => sum + s.energyKwh, 0);
  const revenueBdt = sessions.reduce((sum, s) => sum + s.revenueBdt, 0);
  return {
    sessions: sessions.length,
    energyKwh,
    revenueBdt,
    avgRevenuePerSession: sessions.length ? revenueBdt / sessions.length : 0,
    avgDurationMinutes: withDuration.length
      ? withDuration.reduce((sum, s) => sum + s.durationMinutes, 0) / withDuration.length
      : 0,
  };
}

/** The equal-length window immediately before the selected range. */
export function previousRange(filters: Filters): { from: string; to: string } {
  const len = inclusiveDays(filters.from, filters.to);
  const to = addDays(filters.from, -1);
  return { from: addDays(to, -(len - 1)), to };
}

function ratio(current: number, previous: number): number | null {
  return previous > 0 ? (current - previous) / previous : null;
}

export function comparePeriods(data: NormalizedData, filters: Filters): PeriodComparison {
  const ids = stationIdSet(stationsInScope(data, filters));
  const prev = previousRange(filters);
  const current = totals(data.sessions.filter((s) => ids.has(s.stationId) && dhakaDayKey(s.startMs) >= filters.from && dhakaDayKey(s.startMs) <= filters.to));
  const previous = totals(data.sessions.filter((s) => ids.has(s.stationId) && dhakaDayKey(s.startMs) >= prev.from && dhakaDayKey(s.startMs) <= prev.to));
  return {
    current,
    previous,
    delta: {
      sessions: ratio(current.sessions, previous.sessions),
      energyKwh: ratio(current.energyKwh, previous.energyKwh),
      revenueBdt: ratio(current.revenueBdt, previous.revenueBdt),
      avgRevenuePerSession: ratio(current.avgRevenuePerSession, previous.avgRevenuePerSession),
    },
  };
}

export interface DayPoint {
  dayKey: string;
  sessions: number;
  energyKwh: number;
  revenueBdt: number;
}

export interface DailyComparisonPoint {
  /** 0-based position inside the selected range. */
  index: number;
  /** Current-period day key (for axis labels). */
  dayKey: string;
  sessions: number;
  previousSessions: number;
  revenueBdt: number;
  previousRevenueBdt: number;
  energyKwh: number;
  previousEnergyKwh: number;
}

function dailyMap(data: NormalizedData, filters: Filters, from: string, to: string): Map<string, DayPoint> {
  const ids = stationIdSet(stationsInScope(data, filters));
  const map = new Map<string, DayPoint>();
  for (let day = from; ; day = addDays(day, 1)) {
    map.set(day, { dayKey: day, sessions: 0, energyKwh: 0, revenueBdt: 0 });
    if (day === to) break;
  }
  for (const s of data.sessions) {
    if (!ids.has(s.stationId)) continue;
    const day = dhakaDayKey(s.startMs);
    const point = map.get(day);
    if (!point) continue;
    point.sessions += 1;
    point.energyKwh += s.energyKwh;
    point.revenueBdt += s.revenueBdt;
  }
  return map;
}

/** Zero-filled daily series for the selected range (sparklines, trends). */
export function dailySeries(data: NormalizedData, filters: Filters): DayPoint[] {
  return [...dailyMap(data, filters, filters.from, filters.to).values()];
}

/** Current vs previous period aligned by day position inside the range. */
export function dailyComparison(data: NormalizedData, filters: Filters): DailyComparisonPoint[] {
  const current = [...dailyMap(data, filters, filters.from, filters.to).values()];
  const prev = previousRange(filters);
  const previous = [...dailyMap(data, filters, prev.from, prev.to).values()];
  return current.map((point, i) => ({
    index: i,
    dayKey: point.dayKey,
    sessions: point.sessions,
    previousSessions: previous[i]?.sessions ?? 0,
    revenueBdt: point.revenueBdt,
    previousRevenueBdt: previous[i]?.revenueBdt ?? 0,
    energyKwh: point.energyKwh,
    previousEnergyKwh: previous[i]?.energyKwh ?? 0,
  }));
}

export function scopedSessions(data: NormalizedData, filters: Filters): Session[] {
  return sessionsInScope(data, filters);
}
