"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, Wrench, X } from "lucide-react";
import Link from "next/link";
import type { Fault, Severity, TicketStatus } from "@/lib/data/types";
import { formatDate } from "@/lib/format";
import { SeverityBadge } from "@/components/primitives/StatusBadge";

export interface DrawerFault {
  faultId: string;
  code: string;
  severity: Severity;
  chargerId: string;
  reportedAtMs: number;
}

export interface DrawerTicket {
  technician: string;
  status: TicketStatus;
}

const STATUS_LABEL: Record<TicketStatus, string> = {
  open: "Ticket open",
  in_progress: "Technician working",
  closed: "Ticket closed",
};

/** Fault drawer: the operational detail behind one row of the exception list. */
export function FaultDrawer({
  stationId,
  stationName,
  area,
  faults,
  ticketsByFault,
  stationHref,
}: {
  stationId: string;
  stationName: string;
  area: string;
  faults: Fault[];
  ticketsByFault: Record<string, DrawerTicket | undefined>;
  stationHref: string;
}) {
  const drawerFaults: DrawerFault[] = faults.map((f) => ({
    faultId: f.faultId,
    code: f.code,
    severity: f.severity,
    chargerId: f.chargerId,
    reportedAtMs: f.reportedAtMs,
  }));

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-ink hover:border-line-strong hover:bg-accent-tint"
          aria-label={`Open faults for ${stationName}`}
        >
          Faults ({faults.length})
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40 animate-[gp-fade-in_.2s_ease]" />
        <Dialog.Content
          className="fixed top-0 right-0 z-50 flex h-full w-[min(440px,92vw)] flex-col bg-surface shadow-2xl animate-[gp-slide-in_.25s_ease] focus:outline-none"
          aria-describedby={undefined}
        >
          <div className="flex items-start gap-3 border-b border-line px-5 py-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-faint uppercase">
                {area} · {stationId}
              </p>
              <Dialog.Title className="mt-0.5 truncate font-display text-lg font-semibold">
                {stationName}
              </Dialog.Title>
              <Dialog.Description className="text-sm text-ink-soft">
                {faults.length} open fault{faults.length === 1 ? "" : "s"} needing attention
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="ml-auto grid size-8 shrink-0 place-items-center rounded-lg border border-line hover:bg-surface-2"
                aria-label="Close fault details"
              >
                <X className="size-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="slim-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4">
            <ul className="space-y-3">
              {drawerFaults.map((fault) => {
                const ticket = ticketsByFault[fault.faultId];
                const shortCharger = fault.chargerId.split("-").pop() ?? fault.chargerId;
                return (
                  <li key={fault.faultId} className="rounded-xl border border-line bg-surface-2 p-3.5">
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={fault.severity} />
                      <span className="font-mono text-sm font-semibold tnum">{fault.code}</span>
                      <span className="ml-auto font-mono text-xs text-ink-faint tnum">{shortCharger}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-ink-soft">
                      Reported {formatDate(fault.reportedAtMs)} · {fault.faultId}
                    </p>
                    <p className="mt-2 flex items-center gap-1.5 text-xs font-medium">
                      <Wrench className="size-3.5 text-ink-faint" aria-hidden="true" />
                      {ticket ? (
                        <span>
                          {STATUS_LABEL[ticket.status]} · <span className="text-ink-soft">{ticket.technician}</span>
                        </span>
                      ) : (
                        <span className="font-semibold text-high">No ticket yet — unassigned</span>
                      )}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="border-t border-line px-5 py-4">
            <Link
              href={stationHref}
              className="flex items-center justify-center gap-2 rounded-lg bg-accent-deep px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent"
            >
              Open station detail <ArrowRight className="size-4" />
            </Link>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
