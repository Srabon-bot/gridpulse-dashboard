# GridPulse operations dashboard

## How the layout answers the three questions

The page follows the manager's morning, in order. Each section is numbered after its question.

1. **Is the network healthy right now?** Section 01 leads with a computed headline ("25 stations
   need attention") and a census line (15 of 40 fully healthy, 40 of 172 chargers faulted, fault
   state as of 19 Dec). Then comes a worst-first exception list (worst severity, then critical+high
   count, then oldest fault). Each row opens a drawer with the fault codes, ticket status and
   technician (or "unassigned"), and links through to the station. The ten worst are shown;
   the rest are lower severity. That ordering follows exception-first charge-point platforms
   such as EVtivity and Monta: verdict first, worst sites ranked, normal operation kept quiet.
2. **How is the business doing this week vs last week?** The headline states the revenue delta
   ("Revenue up 3.4% on last week"). Four tiles (revenue, sessions, energy,
   average revenue per session), each with its change against the equal-length period before it
   and a daily sparkline. Below them a daily trend chart overlays this period (solid) against
   the previous one (dashed), with a metric switch. Default week after cleaning: 4,152 sessions,
   ৳4,882,635, both up ~4% / ~3% on the week before.
3. **Where and when is demand highest, and where is capacity unused?** A weekday × hour heatmap
   of session starts (the headline names the busiest hour and the idle chargers) sits beside utilisation bars per station
   (charging minutes used ÷ charger-minutes available) for the hardest-working and quietest
   stations, plus the chargers that had no sessions at all. Utilisation is time-based because
   the question is about unused time. The rows also show kWh per port per day, the throughput
   figure operators benchmark when deciding where to expand. Published networks average
   roughly 16% on the time definition, depending on how downtime is counted.

Station detail answers the same questions for one station: charger cards with fault status,
a KPI strip, a daily trend, faults & tickets, and recent sessions. Date range and area filters
live in the URL (`?from&to&area=`), parsed by one schema on the server, so the overview and
every station page always agree and any filtered view can be pasted into a chat link.

## Two design decisions (and what I set aside)

1. **Exceptions before charts; no composite "health score".** I considered a health gauge and a
   40-station status map. I set both aside: a made-up percentage can't be acted on, and a map
   shows geography when the actual decision is "who do we send where, in what order". An
   exception list sorted worst-first can be worked in seconds, and when everything is fine it
   collapses to one calm line. Severity always pairs an icon with a label, never colour alone.
   Every badge tint measures at least 4.5:1 for text on its background (critical 4.9, high 4.8,
   medium 4.9, low 4.6). The first high and medium shades failed at 3.5:1 and 4.4:1, so I
   darkened them.
2. **Filter state in the URL, not a store.** I considered Zustand/context. I set that aside
   because store state can't be shared, breaks on reload, and creates a second source of truth
   to keep in sync with the server. With URL state the server renders the already-filtered view
   (no spinner, no hydration mismatch), and invalid hand-edited values fall back to defaults
   instead of erroring. Both cases are covered by tests.

The heatmap is the same reasoning applied to charts: the question is *where and when*, so hour
alone (a bar chart) or weekday alone loses a dimension; a 7×24 grid of rectangles needs no
chart library. Averages were avoided where they hide the story. Utilisation is per-station,
not a network mean.

Headlines state findings, not questions. Each section title is computed from the same selector
that fills the section (stations needing attention, revenue delta, busiest hour plus idle
chargers), so size, position and spacing rank the page and the prose stays quiet. The brief
questions are deliberately not repeated on screen; the mapping from each question to its
evidence is the list at the top of these notes. Priority also steps down visually: the health
verdict is the largest type on the page, business smaller, demand smaller again.

## Data anomalies and how I handled them

I profiled every entity before building (counts below are from the real export). Policy is
implemented once in `lib/data/normalize.ts`, unit-tested, and summarised in the UI footer:

- **12 duplicate sessions** — byte-identical rows. Deduped by `session_id` before any summing,
  otherwise revenue/energy double-count.
- **6 negative-energy readings** (down to −75 kWh) — physically impossible. Excluded from every
  aggregate and counted in the footer, never silently summed or deleted without a trace.
- **9 null revenues** — derived as energy × the station's price per kWh and flagged (†) in
  station tables.
- **4 zero-duration sessions** (start = end, positive energy) — kept for energy/revenue,
  excluded from duration averages; they contribute 0 charging minutes.
- **Naive timestamps** — no timezone anywhere. Read as Asia/Dhaka (UTC+6); all day/hour/weekday
  grouping is computed in Dhaka time so results don't depend on the server's timezone.
- Cross-checks that came back clean: no orphan station/charger IDs, sessions always match their
  charger's station, and revenue = energy × price within tolerance on every valid row.
- **47 unresolved faults and 35 faults without tickets** are operational facts, not dirty data,
  and they drive section 01, including 16 open faults that have no technician yet.

Totals were cross-checked with an independent Python pass over the raw file using the same
policy (4,152 valid sessions and ৳4,882,635 in the default week).

## How I used AI tools

I used an AI coding agent for research into operations-dashboard patterns and chart libraries,
for profiling the raw JSON to surface the anomalies above, for scaffolding and boilerplate, and
as a reviewer of the implementation (accessibility, edge cases, consistency). The design
decisions, the cleaning policy and metric definitions are mine; I verified the numbers with an
independent script and locked the cleaning rules in tests so they can be re-derived and checked.
