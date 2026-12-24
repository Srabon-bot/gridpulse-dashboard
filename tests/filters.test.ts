import { describe, expect, it } from "vitest";
import { filtersToSearchParams, parseFilters, type FilterBounds } from "@/lib/filters";

const bounds: FilterBounds = {
  minDay: "2026-11-20",
  maxDay: "2026-12-19",
  areas: ["Banani", "Gulshan"],
};

describe("parseFilters", () => {
  it("defaults to the last 7 days of the dataset", () => {
    const f = parseFilters({}, bounds);
    expect(f.from).toBe("2026-12-13");
    expect(f.to).toBe("2026-12-19");
    expect(f.preset).toBe("7d");
    expect(f.areas).toEqual([]);
  });

  it("reads an explicit range and derives the preset", () => {
    const f = parseFilters({ from: "2026-12-01", to: "2026-12-14" }, bounds);
    expect(f.from).toBe("2026-12-01");
    expect(f.to).toBe("2026-12-14");
    expect(f.preset).toBe("14d");
  });

  it("falls back to defaults on invalid input instead of throwing", () => {
    const f = parseFilters({ from: "banana", to: "2026-12-07" }, bounds);
    // invalid `from` → default (12-13); then from > to, so they swap
    expect(f.from).toBe("2026-12-07");
    expect(f.to).toBe("2026-12-13");
  });

  it("swaps an inverted range", () => {
    const f = parseFilters({ from: "2026-12-19", to: "2026-12-01" }, bounds);
    expect(f.from).toBe("2026-12-01");
    expect(f.to).toBe("2026-12-19");
  });

  it("clamps out-of-bounds dates into the dataset period", () => {
    const f = parseFilters({ from: "2020-01-01", to: "2030-01-01" }, bounds);
    expect(f.from).toBe("2026-11-20");
    expect(f.to).toBe("2026-12-19");
    expect(f.preset).toBe("30d");
  });

  it("parses and sanitizes the area list against known areas", () => {
    const f = parseFilters({ area: "Banani,Nowhere,Gulshan" }, bounds);
    expect(f.areas).toEqual(["Banani", "Gulshan"]);
  });
});

describe("filtersToSearchParams", () => {
  it("omits defaults so the default URL stays clean", () => {
    const f = parseFilters({}, bounds);
    expect(filtersToSearchParams(f, bounds).toString()).toBe("");
  });

  it("serializes a non-default range and areas", () => {
    const f = parseFilters({ from: "2026-12-01", to: "2026-12-07", area: "Banani" }, bounds);
    const qs = filtersToSearchParams(f, bounds).toString();
    expect(qs).toContain("from=2026-12-01");
    expect(qs).toContain("to=2026-12-07");
    expect(qs).toContain("area=Banani");
  });

  it("round-trips through parseFilters", () => {
    const original = parseFilters({ from: "2026-11-25", to: "2026-12-02", area: "Gulshan" }, bounds);
    const qs = filtersToSearchParams(original, bounds);
    const reparsed = parseFilters(Object.fromEntries(qs), bounds);
    expect(reparsed).toEqual(original);
  });
});
