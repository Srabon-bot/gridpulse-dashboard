import { describe, expect, it } from "vitest";
import { normalize } from "@/lib/data/normalize";
import type { RawExport } from "@/lib/data/types";

function fixture(): RawExport {
  return {
    meta: { company: "test", period: "test", currency: "BDT", note: "test" },
    stations: [
      { station_id: "ST-1", name: "Alpha", area: "Banani", lat: 0, lng: 0, opened_on: "2025-01-01", price_per_kwh_bdt: 30 },
    ],
    chargers: [{ charger_id: "ST-1-C1", station_id: "ST-1", type: "DC 50kW" }],
    sessions: [
      { session_id: "S1", charger_id: "ST-1-C1", station_id: "ST-1", start: "2026-12-13T08:00:00", end: "2026-12-13T09:00:00", energy_kwh: 10, revenue_bdt: 300, payment: "Card" },
      // exact duplicate of S1 — must be removed
      { session_id: "S1", charger_id: "ST-1-C1", station_id: "ST-1", start: "2026-12-13T08:00:00", end: "2026-12-13T09:00:00", energy_kwh: 10, revenue_bdt: 300, payment: "Card" },
      // negative energy — must be excluded
      { session_id: "S2", charger_id: "ST-1-C1", station_id: "ST-1", start: "2026-12-13T10:00:00", end: "2026-12-13T11:00:00", energy_kwh: -5, revenue_bdt: 0, payment: "Card" },
      // null revenue — must be derived (20 × 30 = 600)
      { session_id: "S3", charger_id: "ST-1-C1", station_id: "ST-1", start: "2026-12-14T08:00:00", end: "2026-12-14T08:30:00", energy_kwh: 20, revenue_bdt: null, payment: "bKash" },
      // zero duration — kept, flagged
      { session_id: "S4", charger_id: "ST-1-C1", station_id: "ST-1", start: "2026-12-15T08:00:00", end: "2026-12-15T08:00:00", energy_kwh: 5, revenue_bdt: 150, payment: "Card" },
    ],
    faults: [
      { fault_id: "F1", charger_id: "ST-1-C1", station_id: "ST-1", code: "OVERHEAT", severity: "high", reported_at: "2026-12-13T08:00:00", resolved_at: null },
      { fault_id: "F2", charger_id: "ST-1-C1", station_id: "ST-1", code: "NETWORK_LOSS", severity: "low", reported_at: "2026-12-13T08:00:00", resolved_at: "2026-12-14T08:00:00" },
    ],
    tickets: [
      { ticket_id: "T1", fault_id: "F2", technician: "Arif", status: "closed", created_at: "2026-12-13T09:00:00" },
    ],
  };
}

describe("normalize", () => {
  it("removes duplicate sessions and counts them", () => {
    const data = normalize(fixture());
    expect(data.report.duplicateSessionsRemoved).toBe(1);
    expect(data.sessions.filter((s) => s.sessionId === "S1")).toHaveLength(1);
  });

  it("excludes negative-energy sessions from the valid set", () => {
    const data = normalize(fixture());
    expect(data.report.negativeEnergyExcluded).toBe(1);
    expect(data.sessions.some((s) => s.sessionId === "S2")).toBe(false);
  });

  it("derives null revenue from energy × station price and flags it", () => {
    const data = normalize(fixture());
    const s3 = data.sessions.find((s) => s.sessionId === "S3");
    expect(s3?.revenueBdt).toBe(600);
    expect(s3?.revenueDerived).toBe(true);
    expect(data.report.nullRevenueDerived).toBe(1);
  });

  it("keeps zero-duration sessions, flagged, with 0 minutes", () => {
    const data = normalize(fixture());
    const s4 = data.sessions.find((s) => s.sessionId === "S4");
    expect(s4?.zeroDuration).toBe(true);
    expect(s4?.durationMinutes).toBe(0);
    expect(data.report.zeroDurationSessions).toBe(1);
    expect(data.report.rawSessionCount).toBe(5);
    expect(data.sessions).toHaveLength(3);
  });

  it("counts unresolved faults and faults without tickets", () => {
    const data = normalize(fixture());
    expect(data.report.unresolvedFaults).toBe(1);
    expect(data.report.faultsWithoutTickets).toBe(1);
  });
});
