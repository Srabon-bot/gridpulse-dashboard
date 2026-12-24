import { DAY_MS } from "@/lib/dates";
import type { Filters } from "@/lib/filters";
import type { Fault, NormalizedData, Severity, Station } from "@/lib/data/types";
import { stationsInScope } from "./scope";

export const SEVERITY_RANK: Record<Severity, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export interface StationAttention {
  station: Station;
  openFaults: Fault[];
  worstSeverity: Severity;
  criticalCount: number;
  highCount: number;
  /** Open faults with no technician ticket at all. */
  unassignedCount: number;
  /** Distinct chargers with at least one open fault. */
  chargersDown: number;
  /** Age in days of the oldest open fault, relative to the export end. */
  oldestAgeDays: number;
}

export interface HealthSummary {
  stationsNeedingAttention: number;
  stationsInScope: number;
  openFaults: number;
  criticalOpen: number;
  chargersDown: number;
  unassignedOpenFaults: number;
}

function ticketedFaultIds(data: NormalizedData): Set<string> {
  return new Set(data.tickets.map((t) => t.faultId));
}

/**
 * Current operational health: unresolved faults as of the end of the
 * export, scoped by area. The date range does not apply here — an open
 * fault is open regardless of when the manager's window starts.
 */
export function stationAttention(data: NormalizedData, filters: Filters): StationAttention[] {
  const scoped = new Map(stationsInScope(data, filters).map((s) => [s.stationId, s]));
  const ticketed = ticketedFaultIds(data);
  const open = data.faults.filter((f) => f.resolvedAtMs === null && scoped.has(f.stationId));

  const byStation = new Map<string, Fault[]>();
  for (const fault of open) {
    const list = byStation.get(fault.stationId) ?? [];
    list.push(fault);
    byStation.set(fault.stationId, list);
  }

  const attention: StationAttention[] = [];
  for (const [stationId, faults] of byStation) {
    const station = scoped.get(stationId)!;
    const sorted = [...faults].sort(
      (a, b) =>
        SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] ||
        a.reportedAtMs - b.reportedAtMs,
    );
    attention.push({
      station,
      openFaults: sorted,
      worstSeverity: sorted[0].severity,
      criticalCount: faults.filter((f) => f.severity === "critical").length,
      highCount: faults.filter((f) => f.severity === "high").length,
      unassignedCount: faults.filter((f) => !ticketed.has(f.faultId)).length,
      chargersDown: new Set(faults.map((f) => f.chargerId)).size,
      oldestAgeDays: Math.floor(
        (data.periodEndMs - Math.min(...faults.map((f) => f.reportedAtMs))) / DAY_MS,
      ),
    });
  }

  return attention.sort(
    (a, b) =>
      SEVERITY_RANK[b.worstSeverity] - SEVERITY_RANK[a.worstSeverity] ||
      b.criticalCount + b.highCount - (a.criticalCount + a.highCount) ||
      b.openFaults.length - a.openFaults.length ||
      b.oldestAgeDays - a.oldestAgeDays,
  );
}

export function healthSummary(data: NormalizedData, filters: Filters): HealthSummary {
  const attention = stationAttention(data, filters);
  const ticketed = ticketedFaultIds(data);
  const open = attention.flatMap((a) => a.openFaults);
  return {
    stationsNeedingAttention: attention.length,
    stationsInScope: stationsInScope(data, filters).length,
    openFaults: open.length,
    criticalOpen: open.filter((f) => f.severity === "critical").length,
    chargersDown: new Set(open.map((f) => f.chargerId)).size,
    unassignedOpenFaults: open.filter((f) => !ticketed.has(f.faultId)).length,
  };
}
