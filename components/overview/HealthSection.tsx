import Link from "next/link";
import { CircleCheck, TriangleExclamationPoint } from "lucide-react";
import type { HealthSummary, StationAttention } from "@/lib/metrics/health";
import type { DrawerTicket } from "./FaultDrawer";
import { FaultDrawer } from "./FaultDrawer";
import { SectionHeading } from "@/components/primitives/SectionHeading";
import { SeverityBadge } from "@/components/primitives/StatusBadge";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

function severityCounts(a: StationAttention): string {
  const parts: string[] = [];
  if (a.criticalCount > 0) parts.push(`${a.criticalCount} critical`);
  if (a.highCount > 0) parts.push(`${a.highCount} high`);
  const rest = a.openFaults.length - a.criticalCount - a.highCount;
  if (rest > 0) parts.push(`${rest} lower`);
  return parts.join(" · ");
}

/** Question 1: is the network healthy right now, and where do we act first? */
export function HealthSection({
  summary,
  attention,
  queryString,
  ticketsByFault,
  chargersInScope,
  topFaultCodes,
  asOfLabel,
}: {
  summary: HealthSummary;
  attention: StationAttention[];
  queryString: string;
  ticketsByFault: Record<string, DrawerTicket | undefined>;
  chargersInScope: number;
  topFaultCodes: { code: string; count: number }[];
  asOfLabel: string;
}) {
  const total = summary.stationsInScope;
  const healthyStations = total - summary.stationsNeedingAttention;
  const intro =
    attention.length === 0 ? (
      <>
        No station in scope has an open fault. The network is calm — the rest of this page is
        about performance, not problems.
      </>
    ) : (
      <>
        <strong className="font-semibold text-ink">
          {summary.stationsNeedingAttention} of {total} stations
        </strong>{" "}
        need attention · {summary.openFaults} open faults ({summary.criticalOpen} critical) ·{" "}
        {summary.unassignedOpenFaults} open fault{summary.unassignedOpenFaults === 1 ? "" : "s"} with
        no technician yet. Worst first — send people down this list.
      </>
    );

  return (
    <section aria-labelledby="health-heading">
      <SectionHeading
        index="01"
        eyebrow="Network health"
        title="Is the network healthy right now?"
        intro={intro}
      />

      <p
        className="mb-4 flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs text-ink-soft tnum"
        aria-label="Fleet census"
      >
        <span>
          <strong className="font-semibold text-ink">{healthyStations}</strong> of {total} stations
          fully healthy
        </span>
        <span>
          <strong className="font-semibold text-ink">{summary.chargersDown}</strong> of{" "}
          {chargersInScope} chargers faulted
        </span>
        <span>
          fault state as of <strong className="font-semibold text-ink">{asOfLabel}</strong>
        </span>
      </p>

      {attention.length === 0 ? (
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-accent-tint/60 px-5 py-5">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-white">
            <CircleCheck className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h3 id="health-heading" className="font-display text-lg font-semibold">
              All clear in scope
            </h3>
            <p className="text-sm text-ink-soft">
              No unresolved faults across {total} station{total === 1 ? "" : "s"}. Widen the area
              filter above to check the whole network.
            </p>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <h3 id="health-heading" className="sr-only">
            Stations needing attention, worst first
          </h3>
          <div>
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-surface-2">
                <tr className="border-b border-line text-xs font-semibold text-ink-faint">
                  <th scope="col" className="px-4 py-2.5 font-semibold">Station</th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold sm:table-cell">Worst fault</th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">Open faults</th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold md:table-cell">Chargers down</th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold lg:table-cell">Oldest</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {attention.slice(0, 10).map((a) => {
                  const href = `/stations/${a.station.stationId}${queryString ? `?${queryString}` : ""}`;
                  return (
                    <tr key={a.station.stationId} className="border-b border-line/70 transition-colors last:border-0 hover:bg-surface-2">
                      <td className="px-4 py-3">
                        <Link href={href} className="font-semibold text-ink hover:text-accent hover:underline">
                          {a.station.name}
                        </Link>
                        <span className="block text-xs text-ink-faint">
                          {a.station.area} · {a.station.stationId}
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 sm:table-cell">
                        <SeverityBadge severity={a.worstSeverity} />
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-sm font-semibold tnum">{a.openFaults.length}</span>
                        <span className="block text-xs text-ink-soft">{severityCounts(a)}</span>
                        {a.unassignedCount > 0 && (
                          <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-high">
                            <TriangleExclamationPoint className="size-3.5" aria-hidden="true" />
                            {a.unassignedCount} unassigned
                          </span>
                        )}
                      </td>
                      <td className="hidden px-4 py-3 md:table-cell">
                        <span className="font-mono text-sm tnum">{a.chargersDown}</span>
                      </td>
                      <td className="hidden px-4 py-3 lg:table-cell">
                        <span className={cn("font-mono text-sm tnum", a.oldestAgeDays >= 7 && "font-semibold text-high")}>
                          {a.oldestAgeDays}d
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <FaultDrawer
                            stationId={a.station.stationId}
                            stationName={a.station.name}
                            area={a.station.area}
                            faults={a.openFaults}
                            ticketsByFault={Object.fromEntries(
                              a.openFaults.map((f) => [f.faultId, ticketsByFault[f.faultId]]),
                            )}
                            stationHref={href}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line bg-surface-2 px-4 py-2.5 text-xs text-ink-faint">
            Open faults as of {formatNumber(summary.stationsInScope)} stations in scope — current
            state, independent of the date range above. “Unassigned” means no technician ticket exists.
            {attention.length > 10 && (
              <>
                {" "}Showing the 10 worst — {attention.length - 10} more stations have
                lower-severity open faults.
              </>
            )}
            {topFaultCodes.length > 0 && (
              <>
                {" "}Most common open faults:{" "}
                {topFaultCodes.map((c) => `${c.code} (${c.count})`).join(" · ")}.
              </>
            )}
          </p>
        </div>
      )}
    </section>
  );
}
