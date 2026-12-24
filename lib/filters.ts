import { z } from "zod";
import { addDays, dhakaDayKey, inclusiveDays } from "./dates";
import type { NormalizedData } from "./data/types";

/**
 * Filter state lives in the URL (`?from&to&area=Banani,Gulshan`) so views
 * are shareable and consistent. One schema parses it on the server and
 * the client filter bar imports the same types/defaults. Any invalid
 * value (hand-edited URL) falls back to defaults instead of throwing.
 */

export type RangePreset = "7d" | "14d" | "30d" | "custom";

export interface Filters {
  /** "YYYY-MM-DD" (Dhaka day keys, inclusive). */
  from: string;
  to: string;
  /** Empty array = all areas. */
  areas: string[];
  /** Effective preset derived from the range length, for UI highlighting. */
  preset: RangePreset;
}

export interface FilterBounds {
  minDay: string;
  maxDay: string;
  areas: string[];
}

const dayKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00+06:00`)), "invalid day key");

const urlSchema = z.object({
  from: dayKeySchema.optional().catch(undefined),
  to: dayKeySchema.optional().catch(undefined),
  area: z.string().optional().catch(undefined),
});

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function clampDay(day: string, bounds: FilterBounds): string {
  if (day < bounds.minDay) return bounds.minDay;
  if (day > bounds.maxDay) return bounds.maxDay;
  return day;
}

function presetForLength(days: number): RangePreset {
  if (days === 7) return "7d";
  if (days === 14) return "14d";
  if (days === 30) return "30d";
  return "custom";
}

/** Parse raw search params into safe Filters. Never throws. */
export function parseFilters(raw: RawParams, bounds: FilterBounds): Filters {
  const parsed = urlSchema.parse({
    from: first(raw.from),
    to: first(raw.to),
    area: first(raw.area),
  });

  const defaultTo = bounds.maxDay;
  const defaultFrom = addDays(defaultTo, -6);

  let from = parsed.from ? clampDay(parsed.from, bounds) : defaultFrom;
  let to = parsed.to ? clampDay(parsed.to, bounds) : defaultTo;
  if (from > to) [from, to] = [to, from];

  const requested = new Set(
    (parsed.area ?? "")
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean),
  );
  const areas = bounds.areas.filter((a) => requested.has(a));

  return { from, to, areas, preset: presetForLength(inclusiveDays(from, to)) };
}

/** Canonical serialization: defaults are omitted so the default URL stays clean. */
export function filtersToSearchParams(filters: Filters, bounds: FilterBounds): URLSearchParams {
  const params = new URLSearchParams();
  const defaultFrom = addDays(bounds.maxDay, -6);
  if (filters.from !== defaultFrom || filters.to !== bounds.maxDay) {
    params.set("from", filters.from);
    params.set("to", filters.to);
  }
  if (filters.areas.length > 0) params.set("area", filters.areas.join(","));
  return params;
}

/** Filter bounds derived from the dataset itself (period + area list).
 *  Days are keyed by session *start* times: using end times would roll
 *  the last day into 20 Dec (sessions ending after midnight) and shift
 *  every default window by one day. */
export function boundsFromData(data: NormalizedData): FilterBounds {
  const minStartMs = Math.min(data.periodStartMs, ...data.sessions.map((s) => s.startMs));
  const maxStartMs = data.sessions.reduce((max, s) => Math.max(max, s.startMs), data.periodStartMs);
  return {
    minDay: dhakaDayKey(minStartMs),
    maxDay: dhakaDayKey(maxStartMs),
    areas: [...new Set(data.stations.map((s) => s.area))].sort(),
  };
}

/** Day keys for a preset ending at the dataset's last day. */
export function presetRange(preset: Exclude<RangePreset, "custom">, bounds: FilterBounds): Filters {
  const days = preset === "7d" ? 7 : preset === "14d" ? 14 : 30;
  return {
    from: addDays(bounds.maxDay, -(days - 1)),
    to: bounds.maxDay,
    areas: [],
    preset,
  };
}
