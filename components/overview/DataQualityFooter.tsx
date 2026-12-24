"use client";

import * as Popover from "@radix-ui/react-popover";
import { Info } from "lucide-react";
import type { DataQualityReport } from "@/lib/data/types";
import { formatNumber } from "@/lib/format";

/**
 * The data-quality note: one quiet line in the footer, with every rule
 * and count available on demand. The export is raw; saying what was
 * done with it is part of the answer.
 */
export function DataQualityFooter({ report }: { report: DataQualityReport }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-dashed border-line-strong bg-surface-2 px-4 py-3 text-xs text-ink-soft">
      <span className="flex items-center gap-1.5 font-semibold text-ink">
        <Info className="size-4 text-ink-faint" aria-hidden="true" /> Data quality
      </span>
      <span className="tnum">
        {report.duplicateSessionsRemoved} duplicate sessions merged ·{" "}
        {report.negativeEnergyExcluded} invalid energy readings excluded ·{" "}
        {report.nullRevenueDerived} revenues derived · times Asia/Dhaka
      </span>
      <Popover.Root>
        <Popover.Trigger asChild>
          <button
            type="button"
            className="ml-auto font-semibold text-accent hover:underline"
            aria-label="How questionable records were handled"
          >
            What was cleaned?
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="end"
            sideOffset={8}
            className="z-50 w-[min(380px,92vw)] rounded-xl border border-line bg-surface p-4 shadow-xl shadow-black/5 animate-[gp-pop-in_.15s_ease]"
          >
            <h3 className="font-display text-sm font-semibold">How questionable records were handled</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-ink-soft">
              <li>
                <strong className="text-ink">{report.duplicateSessionsRemoved} duplicate sessions</strong>{" "}
                (identical rows) removed by session ID before any summing — otherwise revenue and
                energy would be double-counted. ({formatNumber(report.rawSessionCount)} rows received.)
              </li>
              <li>
                <strong className="text-ink">{report.negativeEnergyExcluded} sessions with negative energy</strong>{" "}
                excluded from every aggregate and counted here, not silently dropped or summed.
              </li>
              <li>
                <strong className="text-ink">{report.nullRevenueDerived} missing revenues</strong>{" "}
                derived as energy × the station&rsquo;s price per kWh, and flagged in station tables.
              </li>
              <li>
                <strong className="text-ink">{report.zeroDurationSessions} zero-duration sessions</strong>{" "}
                kept for energy/revenue; they add 0 minutes to utilisation and are excluded from
                average-duration figures.
              </li>
              <li>
                Timestamps carry no timezone, so they are read as{" "}
                <strong className="text-ink">Asia/Dhaka (UTC+6)</strong>.
              </li>
              <li>
                <strong className="text-ink">{report.unresolvedFaults} unresolved faults</strong> and{" "}
                <strong className="text-ink">{report.faultsWithoutTickets} faults without a ticket</strong>{" "}
                are real operational signals, not errors — they drive section 01.
              </li>
            </ul>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
