import { addDays, dhakaDayKey } from "@/lib/dates";
import type { Filters } from "@/lib/filters";
import type {
  Charger,
  Fault,
  NormalizedData,
  Session,
  Station,
  Ticket,
} from "@/lib/data/types";
import { SEVERITY_RANK } from "./health";
import { inRange } from "./scope";

export function getStation(data: NormalizedData, stationId: string): Station | undefined {
  return data.stations.find((s) => s.stationId === stationId);
}

export function stationChargers(data: NormalizedData, stationId: string): Charger[] {
  return data.chargers
    .filter((c) => c.stationId === stationId)
    .sort((a, b) => a.chargerId.localeCompare(b.chargerId));
}

/** Most recent first, bounded by the caller's slice. */
export function stationSessionsInRange(
  data: NormalizedData,
  stationId: string,
  filters: Filters,
): Session[] {
  return data.sessions
    .filter((s) => s.stationId === stationId && inRange(s, filters))
    .sort((a, b) => b.startMs - a.startMs);
}

/** Open faults first (worst severity, then oldest), then resolved newest-first. */
export function stationFaults(data: NormalizedData, stationId: string): Fault[] {
  return data.faults
    .filter((f) => f.stationId === stationId)
    .sort((a, b) => {
      const aOpen = a.resolvedAtMs === null;
      const bOpen = b.resolvedAtMs === null;
      if (aOpen !== bOpen) return aOpen ? -1 : 1;
      if (aOpen && bOpen) {
        return SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] || a.reportedAtMs - b.reportedAtMs;
      }
      return (b.resolvedAtMs ?? 0) - (a.resolvedAtMs ?? 0);
    });
}

export function ticketForFault(data: NormalizedData, faultId: string): Ticket | undefined {
  return data.tickets.find((t) => t.faultId === faultId);
}

export interface ChargerStatus {
  charger: Charger;
  openFaults: Fault[];
  sessionsInRange: number;
  energyInRange: number;
  lastSessionMs: number | null;
}

export function chargerStatuses(
  data: NormalizedData,
  stationId: string,
  filters: Filters,
): ChargerStatus[] {
  const openByCharger = new Map<string, Fault[]>();
  for (const f of data.faults) {
    if (f.stationId !== stationId || f.resolvedAtMs !== null) continue;
    const list = openByCharger.get(f.chargerId) ?? [];
    list.push(f);
    openByCharger.set(f.chargerId, list);
  }

  return stationChargers(data, stationId).map((charger) => {
    const sessions = data.sessions.filter(
      (s) => s.chargerId === charger.chargerId && inRange(s, filters),
    );
    return {
      charger,
      openFaults: (openByCharger.get(charger.chargerId) ?? []).sort(
        (a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity],
      ),
      sessionsInRange: sessions.length,
      energyInRange: sessions.reduce((sum, s) => sum + s.energyKwh, 0),
      lastSessionMs: sessions.length ? Math.max(...sessions.map((s) => s.startMs)) : null,
    };
  });
}

export interface StationDayPoint {
  dayKey: string;
  sessions: number;
  energyKwh: number;
  revenueBdt: number;
}

/** Zero-filled daily trend for one station over the selected range. */
export function stationDailyTrend(
  data: NormalizedData,
  stationId: string,
  filters: Filters,
): StationDayPoint[] {
  const byDay = new Map<string, StationDayPoint>();
  for (let day = filters.from; ; day = addDays(day, 1)) {
    byDay.set(day, { dayKey: day, sessions: 0, energyKwh: 0, revenueBdt: 0 });
    if (day === filters.to) break;
  }
  for (const s of data.sessions) {
    if (s.stationId !== stationId) continue;
    const point = byDay.get(dhakaDayKey(s.startMs));
    if (!point) continue;
    point.sessions += 1;
    point.energyKwh += s.energyKwh;
    point.revenueBdt += s.revenueBdt;
  }
  return [...byDay.values()];
}
