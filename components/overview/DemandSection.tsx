import Link from "next/link";
import { BatteryCharging } from "lucide-react";
import type { IdleCharger, StationUtilisation } from "@/lib/metrics/capacity";
import type { DemandHeatmap as DemandHeatmapData } from "@/lib/metrics/demand";
import { WEEKDAYS } from "@/lib/metrics/demand";
import { formatNumber } from "@/lib/format";
import { SectionHeading } from "@/components/primitives/SectionHeading";
import { EmptyState } from "@/components/primitives/EmptyState";
import { DemandHeatmap } from "./DemandHeatmap";
import { cn } from "@/lib/utils";

function utilBarClass(utilisation: number): string {
  if (utilisation >= 0.25) return "bg-accent";
  if (utilisation >= 0.12) return "bg-accent-bright";
  return "bg-med";
}

function UtilRow({ row, queryString }: { row: StationUtilisation; queryString: string }) {
  const pct = Math.round(row.utilisation * 1000) / 10;
  return (
    <li className="flex items-center gap-3">
      <Link
        href={`/stations/${row.station.stationId}${queryString ? `?${queryString}` : ""}`}
        className="w-36 shrink-0 truncate text-sm font-medium hover:text-accent hover:underline sm:w-44"
        title={row.station.name}
      >
        {row.station.name}
      </Link>
      <div
        className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-line/70"
        role="img"
        aria-label={`${row.station.name} uses ${pct}% of available charger time`}
      >
        <div
          className={cn("h-full rounded-full", utilBarClass(row.utilisation))}
          style={{ width: `${Math.max(pct, 1.5)}%` }}
        />
      </div>
      <span className="w-14 shrink-0 text-right font-mono text-xs font-semibold tnum">{pct}%</span>
      <span
        className="hidden w-24 shrink-0 text-right font-mono text-xs text-ink-faint tnum xl:block"
        title="kWh delivered per charger per day in the selected range"
      >
        {Math.round(row.kwhPerPortDay)} kWh/p/d
      </span>
    </li>
  );
}

export function DemandSection({
  heatmap,
  networkUtilisation,
  topStations,
  quietStations,
  idle,
  queryString,
  resetHref,
}: {
  heatmap: DemandHeatmapData;
  networkUtilisation: number;
  topStations: StationUtilisation[];
  quietStations: StationUtilisation[];
  idle: IdleCharger[];
  queryString: string;
  resetHref: string;
}) {
  const { cells, maxSessions, peak } = heatmap;
  const hasDemand = maxSessions > 0;
  const peakText = peak
    ? `${WEEKDAYS[peak.weekday]} ${String(peak.hour).padStart(2, "0")}:00`
    : null;

  return (
    <section aria-labelledby="demand-heading">
      <SectionHeading
        index="03"
        eyebrow="Demand & capacity"
        title="Where is demand highest — and capacity wasted?"
        intro={
          hasDemand && peakText ? (
            <>
              Demand concentrates in the{" "}
              <strong className="font-semibold text-ink">evening peak</strong> — the busiest cell is{" "}
              <strong className="font-semibold text-ink">
                {peakText} ({formatNumber(peak!.sessions)} session starts)
              </strong>
              . Quiet stations and idle chargers sit on the right.
            </>
          ) : undefined
        }
      />
      <h3 id="demand-heading" className="sr-only">
        Demand heatmap and capacity utilisation
      </h3>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.65fr_1fr]">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h4 className="font-display text-base font-semibold">Session starts by weekday × hour</h4>
            <span className="text-xs text-ink-faint">selected range & areas · hover a cell for its count</span>
          </div>
          {!hasDemand ? (
            <EmptyState
              title="No demand in this range"
              description="No charging sessions match the selected dates and areas, so there is no heatmap to draw."
              actionHref={resetHref}
            />
          ) : (
            <DemandHeatmap cells={cells} weekdayLabels={[...WEEKDAYS]} />
          )}
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="mb-4 flex items-baseline gap-x-3 gap-y-1">
            <h4 className="font-display text-base font-semibold">Capacity use</h4>
            <span className="text-xs text-ink-faint">charging minutes ÷ available charger time</span>
            <span className="ml-auto font-display text-xl font-semibold tnum">
              {Math.round(networkUtilisation * 1000) / 10}%
            </span>
          </div>

          <h5 className="mb-2 text-xs font-semibold text-ink-faint">
            Hardest working
          </h5>
          <ul className="space-y-2.5">
            {topStations.map((row) => (
              <UtilRow key={row.station.stationId} row={row} queryString={queryString} />
            ))}
          </ul>

          {quietStations.length > 0 && (
            <>
              <h5 className="mt-5 mb-2 text-xs font-semibold text-ink-faint">
                Quietest — capacity going unused
              </h5>
              <ul className="space-y-2.5">
                {quietStations.map((row) => (
                  <UtilRow key={row.station.stationId} row={row} queryString={queryString} />
                ))}
              </ul>
            </>
          )}

          <div className="mt-5 border-t border-line pt-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <BatteryCharging className="size-4 text-med" aria-hidden="true" />
              {idle.length} charger{idle.length === 1 ? "" : "s"} had no sessions
              <span className="font-normal text-ink-faint">(idle capacity)</span>
            </p>
            {idle.length > 0 && (
              <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Idle chargers">
                {idle.slice(0, 8).map(({ charger, station }) => (
                  <li key={charger.chargerId}>
                    <Link
                      href={`/stations/${station.stationId}${queryString ? `?${queryString}` : ""}`}
                      className="inline-flex items-center rounded-full bg-med-tint px-2 py-0.5 font-mono text-[11px] font-medium text-ink tnum hover:ring-1 hover:ring-med"
                      title={`${charger.chargerId} · ${charger.type} · ${station.name}`}
                    >
                      {charger.chargerId.split("-").pop()} · {station.area}
                    </Link>
                  </li>
                ))}
                {idle.length > 8 && (
                  <li className="px-1 py-0.5 text-[11px] font-medium text-ink-faint">
                    +{idle.length - 8} more
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
