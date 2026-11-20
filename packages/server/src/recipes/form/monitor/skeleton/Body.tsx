import { fmt } from "aurora/kit";

// Monitor skeleton: what needs attention now, named; one tile per thing watched, each against its own limit,
// worst first; then the trends. Every word and number is in CONTENT; the layout uses tokens only.
const CONTENT = {
  title: "Cold rooms",
  unit: "°C",
  allClear: "All rooms within limits",
  items: [
    { name: "Freezer 1", value: -19.4, limit: -18, trend: [-20.1, -19.8, -20.2, -19.9, -19.6, -19.4] },
    { name: "Freezer 2", value: -21.0, limit: -18, trend: [-21.3, -21.1, -21.4, -20.9, -21.2, -21.0] },
    { name: "Freezer 3", value: -13.8, limit: -18, trend: [-19.5, -18.9, -17.6, -16.2, -15.1, -13.8] },
    { name: "Chiller A", value: 3.1, limit: 5, trend: [3.4, 3.2, 3.0, 3.3, 3.2, 3.1] },
    { name: "Chiller B", value: 4.6, limit: 5, trend: [3.9, 4.1, 4.2, 4.4, 4.5, 4.6] },
    { name: "Chiller C", value: 2.8, limit: 5, trend: [2.9, 3.0, 2.7, 2.8, 2.9, 2.8] },
  ],
};

type Item = (typeof CONTENT.items)[number];
/** How far over its own limit a room is (positive = over). Every room on one scale. */
const over = (r: Item) => r.value - r.limit;

function Spark({ values, limit }: { values: number[]; limit: number }) {
  const W = 120, H = 32;
  const lo = Math.min(limit, ...values), hi = Math.max(limit, ...values), span = hi - lo || 1;
  const y = (v: number) => H - 2 - ((v - lo) / span) * (H - 4);
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * W},${y(v)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-8 w-full" aria-hidden>
      <line x1={0} x2={W} y1={y(limit)} y2={y(limit)} stroke="var(--line)" strokeDasharray="3 4" />
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

export default function Body() {
  const rows = [...CONTENT.items].sort((a, b) => over(b) - over(a));
  const worst = rows[0];
  const alert = worst && over(worst) > 0;

  return (
    <section className="mx-auto max-w-6xl px-5 py-8 font-body md:px-10">
      <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">{CONTENT.title}</h2>
      <p className={`mt-3 text-xl md:text-2xl ${alert ? "text-accent" : "text-good"}`} role="status">
        {alert ? `${worst.name} is ${fmt(over(worst))}${CONTENT.unit} over its limit` : CONTENT.allClear}
      </p>

      <div className="mt-6 grid gap-px overflow-hidden rounded-xl bg-hair ring-1 ring-hair sm:grid-cols-2 md:grid-cols-3">
        {rows.map((r) => {
          const bad = over(r) > 0;
          return (
            <div key={r.name} className={`bg-page p-4 ${bad ? "text-accent" : "text-muted"}`}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm text-ink-2">{r.name}</span>
                <span className="text-xs text-muted tabular-nums">limit {fmt(r.limit)}{CONTENT.unit}</span>
              </div>
              <p className={`mt-1 font-display text-3xl tabular-nums ${bad ? "text-accent" : "text-ink"}`}>{fmt(r.value)}{CONTENT.unit}</p>
              <Spark values={r.trend} limit={r.limit} />
            </div>
          );
        })}
      </div>
    </section>
  );
}
