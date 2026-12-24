import { inclusiveDays } from "@/lib/dates";
import type { Filters } from "@/lib/filters";
import type { Charger, NormalizedData, Station } from "@/lib/data/types";
import { sessionsInScope, stationsInScope } from "./scope";

export interface StationUtilisation {
  station: Station;
  chargerCount: number;
  sessions: number;
  energyKwh: number;
  /** Energy throughput per charger per day — the metric operators benchmark for expansion. */
  kwhPerPortDay: number;
  usedMinutes: number;
  availableMinutes: number;
  /** used / available, 0..1 (can exceed 1 only if sessions overlap — they don't here). */
  utilisation: number;
}

/**
 * Capacity utilisation per station: minutes actually charging divided by
 * charger-minutes available in the selected range. This is the "where is
 * capacity going unused?" answer — per-station, not a network average.
 */
export function stationUtilisation(data: NormalizedData, filters: Filters): StationUtilisation[] {
  const days = inclusiveDays(filters.from, filters.to);
  const chargersByStation = new Map<string, number>();
  for (const c of data.chargers) chargersByStation.set(c.stationId, (chargersByStation.get(c.stationId) ?? 0) + 1);

  const used = new Map<string, { minutes: number; sessions: number; energyKwh: number }>();
  for (const s of sessionsInScope(data, filters)) {
    const entry = used.get(s.stationId) ?? { minutes: 0, sessions: 0, energyKwh: 0 };
    entry.minutes += s.durationMinutes;
    entry.sessions += 1;
    entry.energyKwh += s.energyKwh;
    used.set(s.stationId, entry);
  }

  return stationsInScope(data, filters)
    .map((station) => {
      const chargerCount = chargersByStation.get(station.stationId) ?? 0;
      const availableMinutes = chargerCount * days * 24 * 60;
      const entry = used.get(station.stationId) ?? { minutes: 0, sessions: 0, energyKwh: 0 };
      return {
        station,
        chargerCount,
        sessions: entry.sessions,
        energyKwh: entry.energyKwh,
        kwhPerPortDay: chargerCount > 0 && days > 0 ? entry.energyKwh / (chargerCount * days) : 0,
        usedMinutes: entry.minutes,
        availableMinutes,
        utilisation: availableMinutes > 0 ? entry.minutes / availableMinutes : 0,
      };
    })
    .sort((a, b) => b.utilisation - a.utilisation);
}

export interface IdleCharger {
  charger: Charger;
  station: Station;
}

/** Chargers with zero sessions in the selected range (in-scope stations only). */
export function idleChargers(data: NormalizedData, filters: Filters): IdleCharger[] {
  const scopedStationIds = new Set(stationsInScope(data, filters).map((s) => s.stationId));
  const stationById = new Map(data.stations.map((s) => [s.stationId, s]));
  const busyChargers = new Set(sessionsInScope(data, filters).map((s) => s.chargerId));
  return data.chargers
    .filter((c) => scopedStationIds.has(c.stationId) && !busyChargers.has(c.chargerId))
    .map((charger) => ({ charger, station: stationById.get(charger.stationId)! }))
    .sort((a, b) => a.station.name.localeCompare(b.station.name) || a.charger.chargerId.localeCompare(b.charger.chargerId));
}

export function networkUtilisation(rows: StationUtilisation[]): number {
  const used = rows.reduce((sum, r) => sum + r.usedMinutes, 0);
  const available = rows.reduce((sum, r) => sum + r.availableMinutes, 0);
  return available > 0 ? used / available : 0;
}
