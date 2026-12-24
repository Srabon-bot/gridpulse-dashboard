"use client";

import { useMemo, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, X } from "lucide-react";
import {
  filtersToSearchParams,
  parseFilters,
  presetRange,
  type FilterBounds,
  type Filters,
  type RangePreset,
} from "@/lib/filters";
import { cn } from "@/lib/utils";

const PRESETS: { value: Exclude<RangePreset, "custom">; label: string }[] = [
  { value: "7d", label: "7 days" },
  { value: "14d", label: "14 days" },
  { value: "30d", label: "30 days" },
];

/**
 * The only client piece of the filter system. It writes filters into the
 * URL with `router.replace`; Server Components read them back via
 * `parseFilters`, so overview and station detail always agree.
 */
export function FilterBar({ bounds }: { bounds: FilterBounds }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const filters = useMemo(
    () => parseFilters(Object.fromEntries(searchParams.entries()), bounds),
    [searchParams, bounds],
  );

  // Local copies for the date inputs (controlled inputs need local state
  // while the native picker edits them), resynced during render when the
  // URL changes underneath us — back button, station link — unless the
  // user is currently editing that input.
  const [fromValue, setFromValue] = useState(filters.from);
  const [toValue, setToValue] = useState(filters.to);
  const [prevRangeKey, setPrevRangeKey] = useState(`${filters.from}|${filters.to}`);
  const rangeKey = `${filters.from}|${filters.to}`;
  if (rangeKey !== prevRangeKey) {
    setPrevRangeKey(rangeKey);
    const active = document.activeElement?.id;
    if (active !== "filter-from") setFromValue(filters.from);
    if (active !== "filter-to") setToValue(filters.to);
  }

  const queryString = filtersToSearchParams(filters, bounds).toString();
  const isModified = queryString !== "";

  function apply(next: Filters) {
    const qs = filtersToSearchParams(next, bounds).toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  function applyPreset(preset: Exclude<RangePreset, "custom">) {
    apply({ ...presetRange(preset, bounds), areas: filters.areas });
  }

  function applyCustom(from: string, to: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return;
    apply(parseFilters({ from, to, area: filters.areas.join(",") }, bounds));
  }

  function toggleArea(area: string) {
    const areas = filters.areas.includes(area)
      ? filters.areas.filter((a) => a !== area)
      : [...filters.areas, area];
    apply({ ...filters, areas });
  }

  const inputClass =
    "rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono text-sm tnum";

  return (
    <div className="border-t border-line bg-surface-2" aria-busy={isPending}>
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
        <span className="text-[11px] font-semibold tracking-[0.14em] text-ink-faint uppercase">
          Range
        </span>
        <div className="flex items-center rounded-lg border border-line bg-surface p-0.5" role="group" aria-label="Date range presets">
          {PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => applyPreset(p.value)}
              aria-pressed={filters.preset === p.value}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                filters.preset === p.value
                  ? "bg-accent-deep text-white"
                  : "text-ink-soft hover:bg-accent-tint hover:text-ink",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <label className="sr-only" htmlFor="filter-from">From date</label>
          <input
            id="filter-from"
            type="date"
            value={fromValue}
            min={bounds.minDay}
            max={bounds.maxDay}
            onChange={(e) => { setFromValue(e.target.value); applyCustom(e.target.value, toValue); }}
            className={inputClass}
          />
          <span aria-hidden="true" className="text-ink-faint">→</span>
          <label className="sr-only" htmlFor="filter-to">To date</label>
          <input
            id="filter-to"
            type="date"
            value={toValue}
            min={bounds.minDay}
            max={bounds.maxDay}
            onChange={(e) => { setToValue(e.target.value); applyCustom(fromValue, e.target.value); }}
            className={inputClass}
          />
        </div>

        <Popover.Root>
          <Popover.Trigger asChild>
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:border-line-strong"
              aria-label="Filter by area"
            >
              {filters.areas.length === 0
                ? "All areas"
                : filters.areas.length === 1
                  ? filters.areas[0]
                  : `${filters.areas.length} areas`}
              <ChevronDown className="size-4 text-ink-faint" />
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="start"
              sideOffset={6}
              className="z-50 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-lg shadow-black/5"
            >
              <p className="px-2 pt-1.5 pb-1 text-[11px] font-semibold tracking-[0.12em] text-ink-faint uppercase">
                Areas — empty means all
              </p>
              <div role="group" aria-label="Areas">
                {bounds.areas.map((area) => {
                  const selected = filters.areas.includes(area);
                  return (
                    <button
                      key={area}
                      type="button"
                      role="checkbox"
                      aria-checked={selected}
                      onClick={() => toggleArea(area)}
                      className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent-tint"
                    >
                      <span
                        className={cn(
                          "grid size-4.5 shrink-0 place-items-center rounded border",
                          selected ? "border-accent bg-accent text-white" : "border-line-strong bg-surface",
                        )}
                      >
                        {selected && <Check className="size-3" strokeWidth={3} />}
                      </span>
                      {area}
                    </button>
                  );
                })}
              </div>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>

        {isModified && (
          <button
            type="button"
            onClick={() => apply({ ...presetRange("7d", bounds), areas: [] })}
            className="flex items-center gap-1 rounded-md px-2 py-1.5 text-sm font-medium text-accent hover:bg-accent-tint"
          >
            <X className="size-3.5" /> Clear
          </button>
        )}

        <span className="ml-auto hidden font-mono text-xs text-ink-faint lg:block tnum" aria-live="polite">
          {filters.from} → {filters.to}
          {filters.areas.length > 0 ? ` · ${filters.areas.join(", ")}` : " · all areas"}
        </span>
      </div>
    </div>
  );
}
