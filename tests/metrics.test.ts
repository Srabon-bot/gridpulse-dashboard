import { describe, expect, it } from "vitest";
import { normalize } from "@/lib/data/normalize";
import type { RawExport } from "@/lib/data/types";
import type { Filters } from "@/lib/filters";
import { comparePeriods, dailyComparison } from "@/lib/metrics/business";
import { healthSummary, stationAttention } from "@/lib/metrics/health";
import { idleChargers, stationUtilisation } from "@/lib/metrics/capacity";
import { chargerStatuses, stationDailyTrend } from "@/lib/metrics/station";

const filters: Filters = { from: "2026-12-13", to: "2026-12-19", areas: [], preset: "7d" };

function fixture() {
  const raw: RawExport = {
    meta: { company: "test", period: "test", currency: "BDT", note: "test" },
    stations: [
      { station_id: "ST-A", name: "Alpha", area: "Banani", lat: 0, lng: 0, opened_on: "2025-01-01", price_per_kwh_bdt: 30 },
      { station_id: "ST-B", name: "Beta", area: "Gulshan", lat: 0, lng: 0, opened_on: "2025-01-01", price_per_kwh_bdt: 30 },
    ],
    chargers: [
      { charger_id: "ST-A-C1", station_id: "ST-A", type: "DC 50kW" },
      { charger_id: "ST-A-C2", station_id: "ST-A", type: "AC 22kW" },
      { charger_id: "ST-B-C1", station_id: "ST-B", type: "DC 120kW" },
    ],
    sessions: [
      // current week (Dec 13–19): 3 sessions, 60 kWh, ৳1800, 150 charging minutes
      { session_id: "S1", charger_id: "ST-A-C1", station_id: "ST-A", start: "2026-12-13T08:00:00", end: "2026-12-13T09:00:00", energy_kwh: 10, revenue_bdt: 300, payment: "Card" },
      { session_id: "S2", charger_id: "ST-A-C1", station_id: "ST-A", start: "2026-12-13T10:00:00", end: "2026-12-13T10:30:00", energy_kwh: 20, revenue_bdt: 600, payment: "Card" },
      { session_id: "S3", charger_id: "ST-A-C2", station_id: "ST-A", start: "2026-12-19T18:00:00", end: "2026-12-19T19:00:00", energy_kwh: 30, revenue_bdt: 900, payment: "bKash" },
      // previous week (Dec 6–12): 1 session
      { session_id: "S0", charger_id: "ST-A-C1", station_id: "ST-A", start: "2026-12-10T08:00:00", end: "2026-12-10T09:00:00", energy_kwh: 20, revenue_bdt: 600, payment: "Card" },
    ],
    faults: [
      { fault_id: "FA1", charger_id: "ST-A-C1", station_id: "ST-A", code: "OVERHEAT", severity: "critical", reported_at: "2026-12-18T08:00:00", resolved_at: null },
      { fault_id: "FA2", charger_id: "ST-A-C2", station_id: "ST-A", code: "NETWORK_LOSS", severity: "high", reported_at: "2026-12-01T08:00:00", resolved_at: null },
      { fault_id: "FB1", charger_id: "ST-B-C1", station_id: "ST-B", code: "CONNECTOR_FAULT", severity: "low", reported_at: "2026-12-19T08:00:00", resolved_at: null },
    ],
    tickets: [
      { ticket_id: "T1", fault_id: "FA2", technician: "Arif", status: "open", created_at: "2026-12-02T08:00:00" },
    ],
  };
  return normalize(raw);
}

describe("business metrics", () => {
  it("totals the selected range and the equal-length previous range", () => {
    const cmp = comparePeriods(fixture(), filters);
    expect(cmp.current.sessions).toBe(3);
    expect(cmp.current.energyKwh).toBe(60);
    expect(cmp.current.revenueBdt).toBe(1800);
    expect(cmp.previous.sessions).toBe(1);
    expect(cmp.delta.sessions).toBeCloseTo(2);
    expect(cmp.delta.revenueBdt).toBeCloseTo(2);
  });

  it("aligns current vs previous day-by-day", () => {
    const points = dailyComparison(fixture(), filters);
    expect(points).toHaveLength(7);
    expect(points[0].sessions).toBe(2);
    expect(points[6].sessions).toBe(1);
  });

  it("respects the area scope", () => {
    const cmp = comparePeriods(fixture(), { ...filters, areas: ["Gulshan"] });
    expect(cmp.current.sessions).toBe(0);
    expect(cmp.delta.sessions).toBeNull();
  });
});

describe("health metrics", () => {
  it("ranks the worst station first and counts unassigned faults", () => {
    const attention = stationAttention(fixture(), filters);
    expect(attention).toHaveLength(2);
    expect(attention[0].station.stationId).toBe("ST-A");
    expect(attention[0].worstSeverity).toBe("critical");
    expect(attention[0].unassignedCount).toBe(1); // FA1 has no ticket, FA2 does
    expect(attention[0].chargersDown).toBe(2);
  });

  it("summarizes open faults across the scope", () => {
    const summary = healthSummary(fixture(), filters);
    expect(summary.openFaults).toBe(3);
    expect(summary.criticalOpen).toBe(1);
    expect(summary.chargersDown).toBe(3);
    expect(summary.unassignedOpenFaults).toBe(2);
  });
});

describe("capacity metrics", () => {
  it("computes utilisation from charging minutes vs available charger-minutes", () => {
    const rows = stationUtilisation(fixture(), filters);
    const alpha = rows.find((r) => r.station.stationId === "ST-A")!;
    expect(alpha.usedMinutes).toBe(150);
    expect(alpha.availableMinutes).toBe(2 * 7 * 24 * 60);
    expect(alpha.utilisation).toBeCloseTo(150 / 20160);
    expect(rows[0].station.stationId).toBe("ST-A");
  });

  it("finds chargers with no sessions in range", () => {
    const idle = idleChargers(fixture(), filters);
    expect(idle.map((i) => i.charger.chargerId)).toEqual(["ST-B-C1"]);
  });
});

describe("station metrics", () => {
  it("builds a zero-filled daily trend", () => {
    const trend = stationDailyTrend(fixture(), "ST-A", filters);
    expect(trend).toHaveLength(7);
    expect(trend.reduce((sum, p) => sum + p.sessions, 0)).toBe(3);
  });

  it("flags chargers with open faults", () => {
    const statuses = chargerStatuses(fixture(), "ST-A", filters);
    const c1 = statuses.find((s) => s.charger.chargerId === "ST-A-C1")!;
    expect(c1.openFaults).toHaveLength(1);
    expect(c1.sessionsInRange).toBe(2);
  });
});
