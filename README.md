# GridPulse — EV Charging Network Operations Dashboard

An operations dashboard over 30 days of raw GridPulse data: 40 stations, 172 chargers and
16,500+ charging sessions across Dhaka (fictional company, built for the ASR Tech frontend
assessment). The overview answers three morning questions in order — *is the network healthy,
how is business vs last week, where is demand vs unused capacity* — and drills down to a
per-station view. See [NOTES.md](./NOTES.md) for the design reasoning, data-cleaning rules,
and AI-use statement.

**Live demo:** https://gridpulse-dashboard.vercel.app

![GridPulse overview](docs/screenshot.png)

## Run

```bash
npm install
npm run dev   # http://localhost:3000
```

## Test & build

```bash
npm test        # 23 Vitest tests: normalization, filter parsing, metrics
npm run build
npm run lint
```

## Structure

- `app/` — routes: `/` overview, `/stations/[stationId]` detail, plus `loading`/`error`/
  `not-found` states. Pages are Server Components; the filter bar and charts are the only
  client islands.
- `lib/data/` — raw-loader + `normalize()` (the one place messy records are handled, with a
  data-quality report) and domain types.
- `lib/metrics/` — pure selectors (health, business comparison, demand heatmap, capacity,
  station detail). Widgets receive typed props; no component filters data itself.
- `lib/filters.ts` — the URL filter schema (`?from&to&area=`) shared by server and client.
- `components/` — `shell/` (masthead + filter bar), `overview/`, `station/`, `primitives/`.

## Decisions in brief

- **Exceptions first.** Health is a worst-first list of stations with open faults (plus ticket
  ownership), not a composite score or a map.
- **Every number has a comparison.** KPIs show change vs the equal-length previous period;
  the trend chart overlays both periods.
- **Utilisation, not averages.** Capacity use is per-station charging minutes ÷ available
  charger-minutes, surfacing quiet stations and idle chargers.
- **Filters in the URL.** Shareable, reload-safe, and identical across views by construction.

## Assumptions

- Timestamps in the export are naive → read as **Asia/Dhaka (UTC+6)**; all grouping is done
  in Dhaka time regardless of server timezone.
- "This week vs last week" = the selected range vs the equal-length range immediately before
  it (default: last 7 days of the export, 13–19 Dec 2026).
- Network health uses fault state at the end of the export (unresolved = open), independent
  of the selected date range.
- Anomaly handling (duplicates, negative energy, null revenue, zero-duration) is documented
  in NOTES.md and summarised in the dashboard footer.

## What I'd do next

- A faults/work-queue page with owners, ages and SLAs.
- Per-charger uptime from fault intervals, so utilisation separates "busy" from "broken".
- A sessions view with distribution (duration/energy percentiles) instead of averages only.
- Live refresh/polling if this were fed by a real API instead of a static export.
