"use client";

import { Fragment, useState } from "react";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface HeatCell {
  sessions: number;
  energyKwh: number;
}

type Metric = "sessions" | "energyKwh";

const METRICS: { value: Metric; label: string; unit: string }[] = [
  { value: "sessions", label: "Sessions", unit: "session starts" },
  { value: "energyKwh", label: "Energy", unit: "kWh delivered" },
];

/**
 * Weekday × hour demand grid with a Sessions/Energy switch — the same
 * "popular times" view real charging platforms ship. Sequential
 * single-hue scale: more = darker. Exact values live in cell titles.
 */
export function DemandHeatmap({
  cells,
  weekdayLabels,
}: {
  cells: HeatCell[][];
  weekdayLabels: string[];
}) {
  const [metric, setMetric] = useState<Metric>("sessions");
  const config = METRICS.find((m) => m.value === metric)!;

  const formatValue = (v: number) => (metric === "sessions" ? formatNumber(v) : formatNumber(Math.round(v)));

  let max = 0;
  let peakWeekday = -1;
  let peakHour = -1;
  cells.forEach((row, weekday) =>
    row.forEach((cell, hour) => {
      if (cell[metric] > max) {
        max = cell[metric];
        peakWeekday = weekday;
        peakHour = hour;
      }
    }),
  );
  const peakLabel =
    peakWeekday >= 0
      ? `${weekdayLabels[peakWeekday]} ${String(peakHour).padStart(2, "0")}:00 with ${formatValue(max)} ${config.unit}`
      : "none";

  return (
    <div>
      <div className="mb-3 flex items-center gap-2" role="group" aria-label="Heatmap metric">
        {METRICS.map((m) => (
          <button
            key={m.value}
            type="button"
            onClick={() => setMetric(m.value)}
            aria-pressed={metric === m.value}
            className={cn(
              "rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors",
              metric === m.value
                ? "border-accent-deep bg-accent-deep text-white"
                : "border-line bg-surface text-ink-soft hover:text-ink",
            )}
          >
            {m.label}
          </button>
        ))}
        <span className="ml-auto text-xs text-ink-faint">{config.unit}</span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[620px]">
          <div
            className="grid items-center gap-[3px]"
            style={{ gridTemplateColumns: "2.25rem repeat(24, minmax(0, 1fr))" }}
            role="img"
            aria-label={`Heatmap of ${config.unit} by weekday and hour. Busiest cell: ${peakLabel}.`}
          >
            <span />
            {Array.from({ length: 24 }, (_, h) => (
              <span key={h} className="text-center font-mono text-[9px] text-ink-faint tnum">
                {h % 3 === 0 || h === 23 ? h : ""}
              </span>
            ))}
            {cells.map((row, weekday) => (
              <Fragment key={weekday}>
                <span className="pr-1 text-right text-[11px] font-semibold text-ink-soft">
                  {weekdayLabels[weekday]}
                </span>
                {row.map((cell, hour) => {
                  const value = cell[metric];
                  const ratio = max ? value / max : 0;
                  const alpha = value === 0 ? 0 : 0.08 + 0.92 * Math.pow(ratio, 0.65);
                  return (
                    <span
                      key={`${weekday}-${hour}`}
                      title={`${weekdayLabels[weekday]} ${String(hour).padStart(2, "0")}:00 — ${formatNumber(cell.sessions)} sessions, ${formatNumber(Math.round(cell.energyKwh))} kWh`}
                      className={cn(
                        "grid h-7 place-items-center rounded-[4px] font-mono text-[9px] tnum transition-transform hover:scale-110",
                        ratio >= 0.5 ? "font-semibold text-white" : "text-transparent",
                      )}
                      style={{ backgroundColor: `rgba(12, 122, 92, ${alpha})` }}
                    >
                      {ratio >= 0.5 ? formatValue(value) : "·"}
                    </span>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 text-[11px] text-ink-faint">
        <span>Fewer</span>
        <span
          className="h-2 w-28 rounded-full"
          style={{
            background:
              "linear-gradient(to right, rgba(12,122,92,0.08), rgba(12,122,92,0.45), rgba(12,122,92,1))",
          }}
          aria-hidden="true"
        />
        <span>More {config.unit}</span>
        <span className="ml-auto font-mono tnum">
          busiest cell: {formatValue(max)} {config.unit}
        </span>
      </div>
    </div>
  );
}
