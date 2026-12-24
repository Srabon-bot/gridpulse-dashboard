"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatBdtCompact, formatKwhCompact, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface TrendPoint {
  label: string;
  energyKwh: number;
  sessions: number;
  revenueBdt: number;
}

type Metric = "energyKwh" | "sessions" | "revenueBdt";

const METRICS: {
  value: Metric;
  label: string;
  format: (v: number) => string;
  axisFormat: (v: number) => string;
}[] = [
  { value: "energyKwh", label: "Energy", format: (v) => `${formatNumber(v)} kWh`, axisFormat: (v) => formatKwhCompact(v) },
  { value: "sessions", label: "Sessions", format: (v) => formatNumber(v), axisFormat: (v) => formatNumber(v) },
  { value: "revenueBdt", label: "Revenue", format: (v) => formatBdtCompact(v), axisFormat: (v) => formatBdtCompact(v) },
];

interface TipPayloadItem {
  value?: number | string;
  color?: string;
}

function TrendTooltip({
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
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 shadow-lg shadow-black/5">
      <p className="text-xs font-semibold text-ink">{label}</p>
      <p className="font-mono text-xs font-semibold tnum">{format(Number(payload[0].value ?? 0))}</p>
    </div>
  );
}

/** One station's recent trend with a metric switch. */
export function TrendChart({ points }: { points: TrendPoint[] }) {
  const [metric, setMetric] = useState<Metric>("energyKwh");
  const config = METRICS.find((m) => m.value === metric)!;

  return (
    <div>
      <div className="mb-3 flex items-center gap-2" role="group" aria-label="Trend metric">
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
        <span className="ml-auto text-xs text-ink-faint">selected range</span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.32} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--line)" strokeDasharray="2 5" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "var(--ink-faint)", fontFamily: "ui-monospace, monospace" }}
            tickLine={false}
            axisLine={{ stroke: "var(--line)" }}
            minTickGap={40}
          />
          <YAxis
            width={52}
            tick={{ fontSize: 11, fill: "var(--ink-faint)", fontFamily: "ui-monospace, monospace" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => config.axisFormat(v)}
          />
          <Tooltip content={<TrendTooltip format={config.format} />} cursor={{ stroke: "var(--line-strong)", strokeDasharray: "3 3" }} />
          <Area
            type="monotone"
            dataKey={metric}
            stroke="var(--accent)"
            strokeWidth={2.2}
            fill="url(#trendFill)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
            animationDuration={500}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
