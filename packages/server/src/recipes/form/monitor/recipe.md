---
title: Monitor
when: a dashboard opened every day to keep an eye on many things over time, putting what needs attention first and the rest calm and dense
tags: monitor, dashboard, status, health, alerts, kpi, track, metrics, operations, live, daily check, at a glance, exceptions
pairs: look/seismograph, look/sage-inspector, motion/fluid
avoid: form/story, motion/scroll-scrub
kit: Stat, Bars, useQuery, fmt, Surface
---
# Monitor

## When it fits

The reader will **open it again and again** to keep an eye on things: servers, rooms, stores, sensors, a pipeline, a budget. "Keep an eye on", "track", "dashboard", "monitor", "status". Many measures over time. It works when it reads in one glance, top left to bottom right.

## How it works

**Layout,** first thing first:
1. **What needs attention now,** named, with its value, in one sentence ("Freezer 3 is 4.2 °C over its limit"), or "All clear" when nothing is. Build that sentence in SQL (`CASE WHEN over > 0 THEN room || ' is over its limit' ELSE 'All rooms within limits' END AS headline`) so it stays true.
2. **One tile or line per thing watched,** each on one scale: its distance from its own normal or limit. The exception in the alert colour (`bad`), or in the accent when the look has no clash with it; the rest muted. Sorted worst first.
3. **The trends** last, small multiples rather than one tangled chart.

As a view: `density: "compact"` sections, a stable title (it is opened every day), the callout first, then KPIs, then the table and lines. As a page design (the skeleton): a status line, a grid of tiles (`grid gap-px md:grid-cols-3`), then a trend strip.

**Data:**<!--local--> a data file or a database the view reads, so it refreshes; <!--/local--><!--hosted--> data is inline in the view; <!--/hosted-->readable column names come from quoted SQL aliases.

**The reader's controls:** few. A time range, a filter by group. No narrative, no immersive opening.

**Calm:** aligned tabular numbers, quiet colour, one alert colour. Nothing moves unless a value changed; a changed tile can flash once.

## Never

- Let an average or a total stand in for the things watched: five stores averaged look fine while one loses money. A total may sit beside them, never instead.
- Eight decorative stat boxes with no exception named.
- A story, a hook or an immersive opening on something opened every morning.
- Continuous animation, pulsing everything, or a title that changes daily.

## Make it yours

- **The things watched** are the reader's units (rooms, regions, services), named their way.
- **The limit** is what "bad" means here: a threshold, a forecast, last week's value.
- **The headline sentence** names the exception in the reader's terms.
- **Density** fits the job: an operations wall can be packed, a weekly money check can breathe.
- **The look**: a terminal for infrastructure, a calm lab look for science, a ledger for finance.

## Example

`examples/monitor.md` (cold rooms, the room over its limit first, each room against its own limit).

## Skeleton

Files `Body.tsx` (the layout) and `content.ts` (`export const CONTENT`: every word and number, as sample values). CONTENT's shape:

```ts
type Content = {
  title: string;
  unit: string;
  allClear: string; // shown when nothing is over its limit
  items: { name: string; value: number; limit: number; trend: number[] }[]; // over when value > limit
};
```

Replace `content.ts` whole with `editFile` `{"path": "content.ts", "content": "export const CONTENT = {…};"}` matching this type; keep `Body.tsx` unless you want a different layout.
