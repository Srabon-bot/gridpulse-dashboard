"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DailyComparisonPoint } from "@/lib/metrics/business";
import { formatBdtCompact, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

type Metric = "revenueBdt" | "sessions" | "energyKwh";

const METRICS: { value: Metric; label: string; previousKey: string; format: (v: number) => string }[] = [
  { value: "revenueBdt", label: "Revenue", previousKey: "previousRevenueBdt", format: (v) => formatBdtCompact(v) },
  { value: "sessions", label: "Sessions", previousKey: "previousSessions", format: (v) => formatNumber(v) },
  { value: "energyKwh", label: "Energy", previousKey: "previousEnergyKwh", format: (v) => `${formatNumber(v)} kWh` },
];

interface TipPayloadItem {
  value?: number | string;
  name?: string;
  color?: string;
  dataKey?: string;
}

function ChartTooltip({
  active,
  payload,
  label,
  format,
}: {
  active?: boolean;
  payload?: TipPayloadItem[];
  label?: string;
  format: (v: number) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 shadow-lg shadow-black/5">
      <p className="mb-1 text-xs font-semibold text-ink">{label}</p>
      {payload.map((item) => (
        <p key={String(item.dataKey)} className="flex items-center gap-2 font-mono text-xs tnum">
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: item.color ?? "var(--accent)" }}
            aria-hidden="true"
          />
          <span className="text-ink-soft">{item.name}</span>
          <span className="ml-auto font-semibold text-ink">{format(Number(item.value ?? 0))}</span>
        </p>
      ))}
    </div>
  );
}

/** Daily trend: selected period (solid) vs the equal-length period before it (dashed). */
export function WeekCompareChart({
  points,
  hasPrevious,
  previousLabel,
}: {
  points: DailyComparisonPoint[];
  hasPrevious: boolean;
  previousLabel?: string;
}) {
  const [metric, setMetric] = useState<Metric>("revenueBdt");
  const config = METRICS.find((m) => m.value === metric)!;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-lg border border-line bg-surface-2 p-0.5" role="group" aria-label="Chart metric">
          {METRICS.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setMetric(m.value)}
              aria-pressed={metric === m.value}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                metric === m.value ? "bg-accent-deep text-white" : "text-ink-soft hover:text-ink",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
        <ul className="ml-auto flex items-center gap-4 text-xs text-ink-soft" aria-hidden="true">
          <li className="flex items-center gap-1.5">
            <span className="h-0.5 w-5 rounded bg-accent" /> This period
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-0 w-5 border-t-2 border-dashed border-ink-faint" />
            {previousLabel ? `Previous (${previousLabel})` : "Previous period"}
          </li>
        </ul>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
          <CartesianGrid stroke="var(--line)" strokeDasharray="2 5" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "var(--ink-faint)", fontFamily: "ui-monospace, monospace" }}
            tickLine={false}
            axisLine={{ stroke: "var(--line)" }}
            minTickGap={48}
          />
          <YAxis
            width={56}
            tick={{ fontSize: 11, fill: "var(--ink-faint)", fontFamily: "ui-monospace, monospace" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => config.format(v)}
          />
          <Tooltip content={<ChartTooltip format={config.format} />} cursor={{ stroke: "var(--line-strong)", strokeDasharray: "3 3" }} />
          <Line
            type="monotone"
            dataKey={metric}
            name="This period"
            stroke="var(--accent)"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
            animationDuration={500}
          />
          <Line
            type="monotone"
            dataKey={config.previousKey}
            name="Previous period"
            stroke="var(--ink-faint)"
            strokeWidth={1.8}
            strokeDasharray="6 4"
            dot={false}
            activeDot={{ r: 3, strokeWidth: 0 }}
            hide={!hasPrevious}
            animationDuration={500}
          />
        </LineChart>
      </ResponsiveContainer>
      {!hasPrevious && (
        <p className="mt-2 text-xs text-ink-faint">
          No earlier data in this export, so there is no previous period to compare against.
        </p>
      )}
    </div>
  );
}
