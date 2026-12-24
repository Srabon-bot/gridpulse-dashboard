import { dhakaHour, dhakaWeekdayMonFirst } from "@/lib/dates";
import type { Filters } from "@/lib/filters";
import type { NormalizedData } from "@/lib/data/types";
import { sessionsInScope } from "./scope";

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export interface HeatmapCell {
  sessions: number;
  energyKwh: number;
}

export interface DemandHeatmap {
  /** cells[weekdayMonFirst][hour] */
  cells: HeatmapCell[][];
  maxSessions: number;
  peak: { weekday: number; hour: number; sessions: number } | null;
}

/**
 * Demand by weekday × hour inside the selected range/scope.
 * Rendered as a CSS grid — rectangles need no chart library.
 */
export function demandHeatmap(data: NormalizedData, filters: Filters): DemandHeatmap {
  const cells: HeatmapCell[][] = Array.from({ length: 7 }, () =>
    Array.from({ length: 24 }, () => ({ sessions: 0, energyKwh: 0 })),
  );
  let maxSessions = 0;
  let peak: DemandHeatmap["peak"] = null;

  for (const s of sessionsInScope(data, filters)) {
    const weekday = dhakaWeekdayMonFirst(s.startMs);
    const hour = dhakaHour(s.startMs);
    const cell = cells[weekday][hour];
    cell.sessions += 1;
    cell.energyKwh += s.energyKwh;
    if (cell.sessions > maxSessions) {
      maxSessions = cell.sessions;
      peak = { weekday, hour, sessions: cell.sessions };
    }
  }

  return { cells, maxSessions, peak };
}

/** Busiest hour label like "18:00" and busiest weekday, for the section intro. */
export function demandHighlights(heatmap: DemandHeatmap): { peakHour: string; peakWeekday: string } | null {
  if (!heatmap.peak) return null;
  return {
    peakHour: `${String(heatmap.peak.hour).padStart(2, "0")}:00`,
    peakWeekday: WEEKDAYS[heatmap.peak.weekday],
  };
}
