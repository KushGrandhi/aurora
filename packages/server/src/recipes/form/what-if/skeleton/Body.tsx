import { useState } from "react";
import { Press, fmt } from "aurora/kit";

// What-if skeleton: the reader's own numbers in a sentence, the result beside them, and what it means over time.
// Every word, number and the formula's inputs are in CONTENT; the layout uses tokens only.
const CONTENT = {
  title: "When will you reach your goal?",
  intro: "Set your own numbers. The date and the curve move as you change them.",
  inputs: [
    { id: "goal", label: "Goal", unit: "$", step: 500, min: 500, max: 50000, value: 8000 },
    { id: "saved", label: "Saved so far", unit: "$", step: 250, min: 0, max: 50000, value: 1500 },
    { id: "monthly", label: "Saved each month", unit: "$", step: 50, min: 50, max: 5000, value: 400 },
  ],
  result: { label: "months to go", none: "Already there" },
  assumption: "Assumes the same amount every month and no interest.",
};

type Inputs = Record<string, number>;
/** The model: months until the goal, and the balance month by month. */
function compute(v: Inputs) {
  const months = Math.max(0, Math.ceil((v.goal - v.saved) / Math.max(1, v.monthly)));
  const path = Array.from({ length: months + 1 }, (_, m) => Math.min(v.goal, v.saved + m * v.monthly));
  return { months, path };
}

function Stepper({ label, unit, value, step, min, max, set }: { label: string; unit: string; value: number; step: number; min: number; max: number; set: (n: number) => void }) {
  const btn = "h-11 w-11 rounded-full text-xl leading-none ring-1";
  return (
    <div className="flex items-center gap-3 border-b border-hair py-3">
      <span className="min-w-0 flex-1 text-ink-2">{label}</span>
      <Press><button type="button" aria-label={`less ${label}`} onClick={() => set(Math.max(min, value - step))} className={`${btn} bg-raised text-ink ring-hair`}>−</button></Press>
      <span className="w-28 text-center font-display text-2xl tabular-nums text-ink">{unit}{fmt(value, "integer")}</span>
      <Press><button type="button" aria-label={`more ${label}`} onClick={() => set(Math.min(max, value + step))} className={`${btn} bg-accent text-white ring-accent`}>+</button></Press>
    </div>
  );
}

export default function Body() {
  const [v, setV] = useState<Inputs>(() => Object.fromEntries(CONTENT.inputs.map((i) => [i.id, i.value])));
  const { months, path } = compute(v);
  const W = 600, H = 200, top = Math.max(1, v.goal);
  const pts = path.map((b, m) => `${(m / Math.max(1, path.length - 1)) * W},${H - (b / top) * (H - 16)}`).join(" ");

  return (
    <section className="mx-auto max-w-6xl px-5 py-12 font-body md:px-10 md:py-16">
      <h2 className="font-display text-4xl leading-tight tracking-[-0.02em] text-ink md:text-6xl">{CONTENT.title}</h2>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-2">{CONTENT.intro}</p>

      <div className="mt-10 grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>{CONTENT.inputs.map((i) => <Stepper key={i.id} {...i} value={v[i.id]} set={(n) => setV((o) => ({ ...o, [i.id]: n }))} />)}</div>
        <div className="text-center md:text-left">
          <p className="font-display text-[clamp(4rem,12vw,9rem)] leading-none tracking-[-0.02em] text-accent tabular-nums">{months === 0 ? "0" : months}</p>
          <p className="mt-2 text-xl text-ink">{months === 0 ? CONTENT.result.none : CONTENT.result.label}</p>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-12 h-auto w-full" role="img" aria-label={`balance reaching the goal in ${months} months`}>
        <line x1={0} x2={W} y1={16} y2={16} stroke="var(--line)" strokeDasharray="4 6" />
        <text x={W} y={10} textAnchor="end" fontSize={12} fill="var(--muted)">goal</text>
        <line x1={0} x2={W} y1={H} y2={H} stroke="var(--line)" />
        {path.length > 1 && <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth={3} strokeLinejoin="round" />}
      </svg>
      <p className="mt-4 text-sm text-muted">{CONTENT.assumption}</p>
    </section>
  );
}
