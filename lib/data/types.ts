/**
 * Domain types for the GridPulse dataset.
 *
 * Raw JSON uses snake_case; everything downstream uses camelCase and
 * epoch milliseconds (number) for timestamps. Timestamps in the raw
 * export are naive (no timezone) — see `normalize.ts` for the policy.
 */

export type ChargerType = "AC 22kW" | "DC 50kW" | "DC 120kW";

export type Severity = "critical" | "high" | "medium" | "low";

export type TicketStatus = "open" | "in_progress" | "closed";

export interface Station {
  stationId: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  openedOn: string;
  pricePerKwhBdt: number;
}

export interface Charger {
  chargerId: string;
  stationId: string;
  type: ChargerType;
}

export interface Session {
  sessionId: string;
  chargerId: string;
  stationId: string;
  /** Epoch ms, parsed as Asia/Dhaka wall time. */
  startMs: number;
  endMs: number;
  durationMinutes: number;
  energyKwh: number;
  revenueBdt: number;
  /** True when revenue was null in the export and derived from energy × price. */
  revenueDerived: boolean;
  /** True when start === end (kept for energy, excluded from duration maths). */
  zeroDuration: boolean;
  payment: string;
}

export interface Fault {
  faultId: string;
  chargerId: string;
  stationId: string;
  code: string;
  severity: Severity;
  reportedAtMs: number;
  resolvedAtMs: number | null;
}

export interface Ticket {
  ticketId: string;
  faultId: string;
  technician: string;
  status: TicketStatus;
  createdAtMs: number;
}

/** What the normalizer fixed or found, surfaced in the data-quality footer. */
export interface DataQualityReport {
  rawSessionCount: number;
  duplicateSessionsRemoved: number;
  negativeEnergyExcluded: number;
  nullRevenueDerived: number;
  zeroDurationSessions: number;
  unresolvedFaults: number;
  faultsWithoutTickets: number;
}

export interface NormalizedData {
  stations: Station[];
  chargers: Charger[];
  /** Valid sessions only: duplicates removed, negative-energy rows excluded. */
  sessions: Session[];
  faults: Fault[];
  tickets: Ticket[];
  report: DataQualityReport;
  /** Epoch ms of the earliest session start / latest activity in the export. */
  periodStartMs: number;
  periodEndMs: number;
}

/* ------------------------------------------------------------------ */
/* Raw export shapes (snake_case, as received)                         */
/* ------------------------------------------------------------------ */

export interface RawStation {
  station_id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  opened_on: string;
  price_per_kwh_bdt: number;
}

export interface RawCharger {
  charger_id: string;
  station_id: string;
  type: ChargerType;
}

export interface RawSession {
  session_id: string;
  charger_id: string;
  station_id: string;
  start: string;
  end: string;
  energy_kwh: number;
  revenue_bdt: number | null;
  payment: string;
}

export interface RawFault {
  fault_id: string;
  charger_id: string;
  station_id: string;
  code: string;
  severity: Severity;
  reported_at: string;
  resolved_at: string | null;
}

export interface RawTicket {
  ticket_id: string;
  fault_id: string;
  technician: string;
  status: TicketStatus;
  created_at: string;
}

export interface RawExport {
  meta: { company: string; period: string; currency: string; note: string };
  stations: RawStation[];
  chargers: RawCharger[];
  sessions: RawSession[];
  faults: RawFault[];
  tickets: RawTicket[];
}
