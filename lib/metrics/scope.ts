import { dhakaDayKey } from "@/lib/dates";
import type { Filters } from "@/lib/filters";
import type { NormalizedData, Session, Station } from "@/lib/data/types";

/** Shared scoping helpers: every widget derives from the same filtered set. */

export function stationsInScope(data: NormalizedData, filters: Filters): Station[] {
  if (filters.areas.length === 0) return data.stations;
  const allowed = new Set(filters.areas);
  return data.stations.filter((s) => allowed.has(s.area));
}

export function stationIdSet(stations: Station[]): Set<string> {
  return new Set(stations.map((s) => s.stationId));
}

export function inRange(session: Session, filters: Filters): boolean {
  const day = dhakaDayKey(session.startMs);
  return day >= filters.from && day <= filters.to;
}

/** Sessions inside the date range and the area scope. */
export function sessionsInScope(data: NormalizedData, filters: Filters): Session[] {
  const ids = stationIdSet(stationsInScope(data, filters));
  return data.sessions.filter((s) => ids.has(s.stationId) && inRange(s, filters));
}
