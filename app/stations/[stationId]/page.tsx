import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, CircleCheck, MapPin, Wrench } from "lucide-react";
import { loadData } from "@/lib/data/raw";
import { DAY_MS, dhakaDayStartMs } from "@/lib/dates";
import { boundsFromData, filtersToSearchParams, parseFilters } from "@/lib/filters";
import {
  formatBdt,
  formatBdtCompact,
  formatDate,
  formatDayKey,
  formatDayMonth,
  formatDuration,
  formatNumber,
  formatTime,
} from "@/lib/format";
import { SEVERITY_RANK } from "@/lib/metrics/health";
import {
  chargerStatuses,
  getStation,
  stationDailyTrend,
  stationFaults,
  stationSessionsInRange,
  ticketForFault,
} from "@/lib/metrics/station";
import { OkBadge, SeverityBadge } from "@/components/primitives/StatusBadge";
import { EmptyState } from "@/components/primitives/EmptyState";
import { TrendChart } from "@/components/station/TrendChart";
import { cn } from "@/lib/utils";

const STATUS_CLASSES: Record<string, string> = {
  open: "bg-med-tint text-med",
  in_progress: "bg-low-tint text-low",
  closed: "bg-accent-tint text-accent",
};

export default async function StationPage({
  params,
  searchParams,
}: {
  params: Promise<{ stationId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Opt this route out of partial prerendering so an unknown station ID
  // returns a real 404 instead of a streamed 200 with the not-found UI.
  await connection();
  const { stationId } = await params;
  const data = loadData();
  const station = getStation(data, stationId);
  if (!station) notFound();

  const bounds = boundsFromData(data);
  const filters = parseFilters(await searchParams, bounds);
  const queryString = filtersToSearchParams(filters, bounds).toString();
  const backHref = queryString ? `/?${queryString}` : "/";
  const resetHref = `/stations/${stationId}`;

  const statuses = chargerStatuses(data, stationId, filters);
  const faults = stationFaults(data, stationId);
  const openFaults = faults.filter((f) => f.resolvedAtMs === null);
  const worstOpen = [...openFaults].sort(
    (a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity],
  )[0];
  const sessions = stationSessionsInRange(data, stationId, filters);
  const trend = stationDailyTrend(data, stationId, filters).map((p) => ({
    ...p,
    label: formatDayMonth(dhakaDayStartMs(p.dayKey)),
  }));

  const totalEnergy = sessions.reduce((sum, s) => sum + s.energyKwh, 0);
  const totalRevenue = sessions.reduce((sum, s) => sum + s.revenueBdt, 0);
  const withDuration = sessions.filter((s) => !s.zeroDuration);
  const avgDuration = withDuration.length
    ? withDuration.reduce((sum, s) => sum + s.durationMinutes, 0) / withDuration.length
    : null;

  const kpis = [
    { label: "Sessions in range", value: formatNumber(sessions.length) },
    { label: "Energy delivered", value: `${formatNumber(totalEnergy)} kWh` },
    { label: "Revenue", value: formatBdtCompact(totalRevenue), title: formatBdt(totalRevenue) },
    { label: "Avg session length", value: avgDuration !== null ? formatDuration(avgDuration) : "—" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to overview
          <span className="text-ink-faint">(filters kept)</span>
        </Link>

        <div className="mt-3 flex flex-wrap items-start gap-x-6 gap-y-3">
          <div className="min-w-0">
            <h1 className="font-display text-[32px] leading-tight font-bold tracking-tight">
              {station.name}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5 text-ink-faint" aria-hidden="true" /> {station.area}
              </span>
              <span className="font-mono text-xs tnum">{station.stationId}</span>
              <span>Opened {formatDate(dhakaDayStartMs(station.openedOn))}</span>
              <span>
                <span className="font-mono font-semibold tnum">৳{station.pricePerKwhBdt}</span>/kWh
              </span>
              <span>{statuses.length} chargers</span>
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {worstOpen ? (
              <SeverityBadge severity={worstOpen.severity} className="px-2.5 py-1 text-xs" />
            ) : (
              <OkBadge label="No open faults" className="px-2.5 py-1 text-xs" />
            )}
            <span className="font-mono text-xs text-ink-faint tnum">
              {openFaults.length} open
            </span>
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-2 divide-line rounded-2xl border border-line bg-surface max-md:gap-px md:grid-cols-4 md:divide-x">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="px-5 py-4">
            <dt className="text-[11px] font-semibold tracking-[0.12em] text-ink-faint uppercase">{kpi.label}</dt>
            <dd className="mt-1.5 font-display text-2xl font-semibold tracking-tight tnum" title={kpi.title}>
              {kpi.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="-mt-5 font-mono text-xs text-ink-faint tnum">
        Range {formatDayKey(filters.from)} – {formatDayKey(filters.to)}
        {filters.areas.length > 0 && !filters.areas.includes(station.area)
          ? ` · note: ${station.area} is outside the area filter, but you opened this station directly`
          : ""}
      </p>

      <section aria-labelledby="chargers-heading">
        <h2 id="chargers-heading" className="mb-3 font-display text-lg font-semibold">
          Chargers
        </h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {statuses.map(({ charger, openFaults: chargerFaults, sessionsInRange, energyInRange, lastSessionMs }) => {
            const shortId = charger.chargerId.split("-").pop() ?? charger.chargerId;
            const worst = chargerFaults[0];
            return (
              <li
                key={charger.chargerId}
                className={cn(
                  "rounded-2xl border bg-surface p-4",
                  worst ? "border-crit/40" : "border-line",
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg font-bold tnum">{shortId}</span>
                  <span className="font-mono text-xs text-ink-faint tnum">{charger.chargerId}</span>
                  <span className="ml-auto rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-ink-soft ring-1 ring-line">
                    {charger.type}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  {worst ? (
                    <>
                      <SeverityBadge severity={worst.severity} />
                      <span className="font-mono text-xs font-semibold tnum">{worst.code}</span>
                    </>
                  ) : (
                    <span className="flex items-center gap-1.5 text-sm font-medium text-accent">
                      <CircleCheck className="size-4" aria-hidden="true" /> Available
                    </span>
                  )}
                </div>
                <p className="mt-2.5 text-xs text-ink-soft tnum">
                  {sessionsInRange} sessions in range · {formatNumber(energyInRange)} kWh
                  {lastSessionMs
                    ? ` · last ${formatDayMonth(lastSessionMs)}, ${formatTime(lastSessionMs)}`
                    : " · no sessions yet"}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="trend-heading" className="rounded-2xl border border-line bg-surface p-5">
          <div className="mb-3 flex items-baseline gap-3">
            <h2 id="trend-heading" className="font-display text-lg font-semibold">Recent trend</h2>
            <span className="text-xs text-ink-faint">daily, selected range</span>
          </div>
          {sessions.length === 0 ? (
            <EmptyState
              title="No sessions in range"
              description="This station charged nothing in the selected dates. Widen the range above or reset the filters."
              actionHref={resetHref}
            />
          ) : (
            <TrendChart points={trend} />
          )}
        </section>

        <section aria-labelledby="faults-heading" className="rounded-2xl border border-line bg-surface p-5">
          <div className="mb-3 flex items-baseline gap-3">
            <h2 id="faults-heading" className="font-display text-lg font-semibold">Faults & tickets</h2>
            <span className="text-xs text-ink-faint">
              {openFaults.length} open · {faults.length} total
            </span>
          </div>
          {openFaults.length === 0 ? (
            <p className="flex items-center gap-2 rounded-xl bg-accent-tint/70 px-4 py-3.5 text-sm font-medium text-accent-deep">
              <CircleCheck className="size-5" aria-hidden="true" /> No faults reported for this station.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {openFaults.map((fault) => {
                const ticket = ticketForFault(data, fault.faultId);
                const isOpen = fault.resolvedAtMs === null;
                const ageDays = Math.floor((data.periodEndMs - fault.reportedAtMs) / DAY_MS);
                return (
                  <li key={fault.faultId} className="rounded-xl border border-line bg-surface-2 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={fault.severity} />
                      <span className="font-mono text-sm font-semibold tnum">{fault.code}</span>
                      <span className="ml-auto font-mono text-[11px] text-ink-faint tnum">
                        {fault.chargerId.split("-").pop()}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-ink-soft tnum">
                      {isOpen ? (
                        <>Open {ageDays}d · reported {formatDate(fault.reportedAtMs)}</>
                      ) : (
                        <>Resolved {formatDate(fault.resolvedAtMs!)} · reported {formatDate(fault.reportedAtMs)}</>
                      )}
                    </p>
                    <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                      <Wrench className="size-3.5 text-ink-faint" aria-hidden="true" />
                      {ticket ? (
                        <>
                          <span className={cn("rounded-full px-2 py-0.5 font-semibold", STATUS_CLASSES[ticket.status])}>
                            {ticket.status.replace("_", " ")}
                          </span>
                          <span className="text-ink-soft">{ticket.technician}</span>
                        </>
                      ) : (
                        <span className="font-semibold text-high">Unassigned — no ticket</span>
                      )}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
          {faults.length > openFaults.length && (
            <p className="mt-3 text-xs text-ink-faint">
              Plus {faults.length - openFaults.length} resolved fault
              {faults.length - openFaults.length === 1 ? "" : "s"} in this export — resolved
              items are omitted to keep the work list actionable.
            </p>
          )}
        </section>
      </div>

      <section aria-labelledby="sessions-heading" className="rounded-2xl border border-line bg-surface">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-5 pt-5 pb-3">
          <h2 id="sessions-heading" className="font-display text-lg font-semibold">Recent sessions</h2>
          <span className="text-xs text-ink-faint">
            latest {Math.min(15, sessions.length)} of {formatNumber(sessions.length)} in range
          </span>
        </div>
        {sessions.length === 0 ? (
          <EmptyState
            title="No sessions in range"
            description="No charging sessions for this station in the selected dates. Try a wider range above."
            actionHref={resetHref}
          />
        ) : (
          <div className="overflow-x-auto px-2 pb-3">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-y border-line bg-surface-2 text-[11px] font-semibold tracking-[0.12em] text-ink-faint uppercase">
                  <th scope="col" className="px-3 py-2 font-semibold">Started (Dhaka)</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Charger</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">Energy</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">Revenue</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Payment</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Length</th>
                </tr>
              </thead>
              <tbody>
                {sessions.slice(0, 15).map((s) => (
                  <tr key={s.sessionId} className="border-b border-line/60 last:border-0 hover:bg-surface-2">
                    <td className="px-3 py-2.5 font-mono text-xs whitespace-nowrap tnum">
                      {formatDayMonth(s.startMs)} {formatTime(s.startMs)}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs tnum">
                      {s.chargerId.split("-").pop()}
                      <span className="text-ink-faint"> · {s.chargerId}</span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-sm tnum">{s.energyKwh.toFixed(1)} kWh</td>
                    <td className="px-3 py-2.5 text-right font-mono text-sm tnum">
                      {formatBdt(s.revenueBdt)}
                      {s.revenueDerived && (
                        <sup className="ml-0.5 text-[10px] font-semibold text-med" title="Revenue was missing in the export and derived from energy × price">
                          †
                        </sup>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-sm text-ink-soft">{s.payment}</td>
                    <td className="px-3 py-2.5 font-mono text-sm text-ink-soft tnum">
                      {s.zeroDuration ? <span title="Start equals end in the export">0m *</span> : formatDuration(s.durationMinutes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="px-3 pt-2 text-xs text-ink-faint">
              † revenue derived (missing in export, computed as energy × ৳{station.pricePerKwhBdt}/kWh). * zero-duration record: kept for energy, contributes no charging minutes.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
