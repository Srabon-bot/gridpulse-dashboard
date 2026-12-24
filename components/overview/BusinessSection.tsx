import type { DayPoint, PeriodComparison } from "@/lib/metrics/business";
import { formatBdt, formatBdtCompact, formatKwhCompact, formatNumber } from "@/lib/format";
import { SectionHeading } from "@/components/primitives/SectionHeading";
import { Delta } from "@/components/primitives/Delta";
import { Sparkline } from "@/components/primitives/Sparkline";
import { EmptyState } from "@/components/primitives/EmptyState";
import { WeekCompareChart } from "./WeekCompareChart";

function MetricTile({
  label,
  value,
  fullValue,
  delta,
  sparkValues,
  sparkLabel,
}: {
  label: string;
  value: string;
  fullValue?: string;
  delta: number | null;
  sparkValues: number[];
  sparkLabel: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-faint uppercase">{label}</p>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-display text-[30px] leading-none font-semibold tracking-tight tnum" title={fullValue}>
          {value}
        </span>
        <Delta ratio={delta} />
      </div>
      <Sparkline values={sparkValues} label={sparkLabel} className="mt-3 h-9 w-full" />
    </div>
  );
}

export function BusinessSection({
  comparison,
  daily,
  chartPoints,
  hasPrevious,
  resetHref,
}: {
  comparison: PeriodComparison;
  daily: DayPoint[];
  chartPoints: React.ComponentProps<typeof WeekCompareChart>["points"];
  hasPrevious: boolean;
  resetHref: string;
}) {
  const { current, delta } = comparison;
  const revenues = daily.map((d) => d.revenueBdt);
  const sessions = daily.map((d) => d.sessions);
  const energy = daily.map((d) => d.energyKwh);
  const avgPerDay = daily.map((d) => (d.sessions ? d.revenueBdt / d.sessions : 0));

  return (
    <section aria-labelledby="business-heading">
      <SectionHeading
        index="02"
        eyebrow="Business performance"
        title="How is the business doing?"
        intro={
          <>
            Selected period against the equal-length period just before it. Deltas are shown on
            every number — a total on its own says very little.
          </>
        }
      />
      <h3 id="business-heading" className="sr-only">
        Key figures versus previous period
      </h3>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricTile
          label="Revenue"
          value={formatBdtCompact(current.revenueBdt)}
          fullValue={formatBdt(current.revenueBdt)}
          delta={delta.revenueBdt}
          sparkValues={revenues}
          sparkLabel="Daily revenue trend"
        />
        <MetricTile
          label="Charging sessions"
          value={formatNumber(current.sessions)}
          delta={delta.sessions}
          sparkValues={sessions}
          sparkLabel="Daily sessions trend"
        />
        <MetricTile
          label="Energy delivered"
          value={`${formatKwhCompact(current.energyKwh)} kWh`}
          fullValue={`${formatNumber(current.energyKwh)} kWh`}
          delta={delta.energyKwh}
          sparkValues={energy}
          sparkLabel="Daily energy trend"
        />
        <MetricTile
          label="Avg revenue / session"
          value={formatBdt(current.avgRevenuePerSession)}
          delta={delta.avgRevenuePerSession}
          sparkValues={avgPerDay}
          sparkLabel="Daily average revenue per session trend"
        />
      </div>

      <div className="mt-4 rounded-2xl border border-line bg-surface p-5">
        <div className="mb-1 flex items-baseline gap-3">
          <h3 className="font-display text-base font-semibold">Daily trend</h3>
          <span className="text-xs text-ink-faint">day-by-day, aligned with the previous period</span>
        </div>
        {current.sessions === 0 ? (
          <EmptyState
            title="No sessions in this range"
            description="Nothing was charged in the selected period and areas, so there is no trend to draw. Try a wider date range or another area."
            actionHref={resetHref}
          />
        ) : (
          <WeekCompareChart points={chartPoints} hasPrevious={hasPrevious} />
        )}
      </div>
    </section>
  );
}
