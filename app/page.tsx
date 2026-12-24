import { loadData } from "@/lib/data/raw";
import { dhakaDayStartMs } from "@/lib/dates";
import {
  boundsFromData,
  filtersToSearchParams,
  parseFilters,
} from "@/lib/filters";
import { formatDayKey, formatDayMonth, formatNumber } from "@/lib/format";
import { healthSummary, stationAttention } from "@/lib/metrics/health";
import { comparePeriods, dailyComparison, dailySeries, previousRange, scopedSessions } from "@/lib/metrics/business";
import { demandHeatmap } from "@/lib/metrics/demand";
import { idleChargers, networkUtilisation, stationUtilisation } from "@/lib/metrics/capacity";
import { HealthSection } from "@/components/overview/HealthSection";
import { BusinessSection } from "@/components/overview/BusinessSection";
import { DemandSection } from "@/components/overview/DemandSection";
import { DataQualityFooter } from "@/components/overview/DataQualityFooter";
import type { DrawerTicket } from "@/components/overview/FaultDrawer";

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const data = loadData();
  const bounds = boundsFromData(data);
  const filters = parseFilters(await searchParams, bounds);

  const summary = healthSummary(data, filters);
  const attention = stationAttention(data, filters);
  const comparison = comparePeriods(data, filters);
  const daily = dailySeries(data, filters);
  const chartPoints = dailyComparison(data, filters).map((p) => ({
    ...p,
    label: formatDayMonth(dhakaDayStartMs(p.dayKey)),
  }));
  const heatmap = demandHeatmap(data, filters);
  const utilisation = stationUtilisation(data, filters);
  const topStations = utilisation.slice(0, 5);
  const topIds = new Set(topStations.map((r) => r.station.stationId));
  const quietStations = [...utilisation]
    .reverse()
    .filter((r) => !topIds.has(r.station.stationId))
    .slice(0, 5);
  const idle = idleChargers(data, filters);
  const sessionCount = scopedSessions(data, filters).length;
  const queryString = filtersToSearchParams(filters, bounds).toString();

  const prev = previousRange(filters);
  const prevLabel = `${formatDayMonth(dhakaDayStartMs(prev.from))} – ${formatDayKey(prev.to)}`;
  const inScopeIds = new Set(
    data.stations
      .filter((s) => filters.areas.length === 0 || filters.areas.includes(s.area))
      .map((s) => s.stationId),
  );
  const chargersInScope = data.chargers.filter((c) => inScopeIds.has(c.stationId)).length;
  const codeCounts = new Map<string, number>();
  for (const a of attention) {
    for (const f of a.openFaults) codeCounts.set(f.code, (codeCounts.get(f.code) ?? 0) + 1);
  }
  const topFaultCodes = [...codeCounts]
    .map(([code, count]) => ({ code, count }))
    .sort((x, y) => y.count - x.count)
    .slice(0, 3);

  const ticketsByFault: Record<string, DrawerTicket | undefined> = {};
  for (const ticket of data.tickets) {
    ticketsByFault[ticket.faultId] ??= { technician: ticket.technician, status: ticket.status };
  }

  return (
    <div className="space-y-16">
      <h1 className="sr-only">GridPulse operations overview</h1>

      <p className="font-mono text-xs text-ink-faint tnum" aria-live="polite">
        Showing {formatDayKey(filters.from)} – {formatDayKey(filters.to)} ·{" "}
        {filters.areas.length ? filters.areas.join(", ") : "all areas"} ·{" "}
        {formatNumber(sessionCount)} sessions in scope
      </p>

      <HealthSection
        summary={summary}
        attention={attention}
        queryString={queryString}
        ticketsByFault={ticketsByFault}
        chargersInScope={chargersInScope}
        topFaultCodes={topFaultCodes}
        asOfLabel={formatDayKey(bounds.maxDay)}
      />

      <BusinessSection
        comparison={comparison}
        daily={daily}
        chartPoints={chartPoints}
        hasPrevious={comparison.previous.sessions > 0}
        prevLabel={prevLabel}
        resetHref="/"
      />

      <DemandSection
        heatmap={heatmap}
        networkUtilisation={networkUtilisation(utilisation)}
        topStations={topStations}
        quietStations={quietStations}
        idle={idle}
        queryString={queryString}
        resetHref="/"
      />

      <DataQualityFooter report={data.report} />
    </div>
  );
}
