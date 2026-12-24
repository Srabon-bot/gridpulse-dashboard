import { parseDhakaTimestamp } from "@/lib/dates";
import type {
  Charger,
  DataQualityReport,
  Fault,
  NormalizedData,
  RawExport,
  Session,
  Station,
  Ticket,
} from "./types";

/**
 * Normalizes the raw GridPulse export into typed domain data.
 *
 * Anomaly policy (also in NOTES.md and the UI footer):
 * - Duplicate session_ids: the duplicates are byte-identical rows, so we
 *   keep the first occurrence and drop the rest. (12 rows)
 * - Negative energy_kwh: physically impossible readings. Excluded from
 *   every aggregate and counted, never silently summed. (6 rows)
 * - Null revenue_bdt: derived as energy × the station's price_per_kwh and
 *   flagged `revenueDerived`. (9 rows)
 * - Zero-duration sessions (start === end, positive energy): kept for
 *   energy/revenue, they contribute 0 minutes to utilisation. (4 rows)
 * - Naive timestamps: parsed as Asia/Dhaka (UTC+6).
 *
 * This function is pure and unit-tested; `raw.ts` feeds it the real file.
 */
export function normalize(raw: RawExport): NormalizedData {
  const stations: Station[] = raw.stations.map((s) => ({
    stationId: s.station_id,
    name: s.name,
    area: s.area,
    lat: s.lat,
    lng: s.lng,
    openedOn: s.opened_on,
    pricePerKwhBdt: s.price_per_kwh_bdt,
  }));
  const priceByStation = new Map(stations.map((s) => [s.stationId, s.pricePerKwhBdt]));

  const chargers: Charger[] = raw.chargers.map((c) => ({
    chargerId: c.charger_id,
    stationId: c.station_id,
    type: c.type,
  }));

  const report: DataQualityReport = {
    rawSessionCount: raw.sessions.length,
    duplicateSessionsRemoved: 0,
    negativeEnergyExcluded: 0,
    nullRevenueDerived: 0,
    zeroDurationSessions: 0,
    unresolvedFaults: 0,
    faultsWithoutTickets: 0,
  };

  const seenSessionIds = new Set<string>();
  const sessions: Session[] = [];

  for (const r of raw.sessions) {
    if (seenSessionIds.has(r.session_id)) {
      report.duplicateSessionsRemoved += 1;
      continue;
    }
    seenSessionIds.add(r.session_id);

    if (r.energy_kwh < 0) {
      report.negativeEnergyExcluded += 1;
      continue;
    }

    const startMs = parseDhakaTimestamp(r.start);
    const endMs = parseDhakaTimestamp(r.end);
    const zeroDuration = endMs === startMs;
    if (zeroDuration) report.zeroDurationSessions += 1;

    let revenueBdt = r.revenue_bdt;
    let revenueDerived = false;
    if (revenueBdt === null) {
      revenueBdt = r.energy_kwh * (priceByStation.get(r.station_id) ?? 0);
      revenueDerived = true;
      report.nullRevenueDerived += 1;
    }

    sessions.push({
      sessionId: r.session_id,
      chargerId: r.charger_id,
      stationId: r.station_id,
      startMs,
      endMs,
      durationMinutes: Math.max(0, (endMs - startMs) / 60000),
      energyKwh: r.energy_kwh,
      revenueBdt,
      revenueDerived,
      zeroDuration,
      payment: r.payment,
    });
  }

  const faults: Fault[] = raw.faults.map((f) => ({
    faultId: f.fault_id,
    chargerId: f.charger_id,
    stationId: f.station_id,
    code: f.code,
    severity: f.severity,
    reportedAtMs: parseDhakaTimestamp(f.reported_at),
    resolvedAtMs: f.resolved_at ? parseDhakaTimestamp(f.resolved_at) : null,
  }));
  report.unresolvedFaults = faults.filter((f) => f.resolvedAtMs === null).length;

  const tickets: Ticket[] = raw.tickets.map((t) => ({
    ticketId: t.ticket_id,
    faultId: t.fault_id,
    technician: t.technician,
    status: t.status,
    createdAtMs: parseDhakaTimestamp(t.created_at),
  }));

  const ticketedFaultIds = new Set(tickets.map((t) => t.faultId));
  report.faultsWithoutTickets = faults.filter((f) => !ticketedFaultIds.has(f.faultId)).length;

  const periodStartMs = Math.min(...sessions.map((s) => s.startMs));
  const periodEndMs = Math.max(
    ...sessions.map((s) => s.endMs),
    ...faults.map((f) => f.resolvedAtMs ?? f.reportedAtMs),
  );

  return { stations, chargers, sessions, faults, tickets, report, periodStartMs, periodEndMs };
}
