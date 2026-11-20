import { ControlBar, Press, useClock } from "aurora/kit";

// Explainer skeleton: a drawing driven by one number (the clock), beside a panel with the current stage,
// a stage switcher that is also the legend, readouts and controls. Every word and number is in CONTENT.
const CONTENT = {
  title: "How a heat pump moves heat",
  intro: "It doesn't make heat. It carries heat from the cold air outside to the warm room inside, round one loop of fluid.",
  stages: [
    { name: "Evaporate", text: "Cold fluid passes through the outdoor coil. Even winter air is warmer, so the fluid boils and soaks up heat.", temp: -8 },
    { name: "Compress", text: "The compressor squeezes the gas. Squeezing packs the heat closer together and the gas gets hot.", temp: 70 },
    { name: "Condense", text: "The hot gas runs through the indoor coil, gives its heat to the room and turns back into liquid.", temp: 35 },
    { name: "Expand", text: "A valve lets the pressure drop. The liquid becomes very cold again, ready to pick up more heat outside.", temp: -12 },
  ],
  readout: { label: "Fluid temperature", unit: "°C" },
};

const W = 640, H = 400;
// The loop's four corners; stage i runs from corner i to corner i + 1.
const CORNERS: [number, number][] = [[120, 300], [120, 100], [520, 100], [520, 300]];

function pointAt(u: number): [number, number] {
  const n = CORNERS.length;
  const k = ((u % n) + n) % n;
  const i = Math.floor(k), f = k - i;
  const [x0, y0] = CORNERS[i], [x1, y1] = CORNERS[(i + 1) % n];
  return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f];
}

export default function Body() {
  const { stages, readout } = CONTENT;
  const n = stages.length;
  const clock = useClock({ speed: 0.5, period: n });
  const i = Math.max(0, Math.min(n - 1, Math.floor(clock.t)));
  const stage = stages[i];
  const dots = [0, 0.25, 0.5, 0.75].map((o) => pointAt(clock.t + o));

  return (
    <section className="mx-auto max-w-6xl px-5 py-12 font-body md:px-10 md:py-16">
      <h2 className="font-display text-4xl leading-tight tracking-[-0.02em] text-ink md:text-6xl">{CONTENT.title}</h2>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">{CONTENT.intro}</p>

      <div className="mt-10 grid gap-8 md:grid-cols-[minmax(0,1fr)_320px]">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${CONTENT.title}: ${stage.name}`}>
          <polygon points={CORNERS.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--line)" strokeWidth={10} strokeLinejoin="round" />
          {CORNERS.map((p, k) => {
            const q = CORNERS[(k + 1) % n];
            return <line key={k} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={k === i ? "var(--accent)" : "var(--ink-2)"} strokeWidth={k === i ? 4 : 1.5} />;
          })}
          {dots.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={6} fill="var(--accent)" />)}
          {stages.map((s, k) => {
            const [x, y] = pointAt(k + 0.5);
            const dx = x < W / 2 ? -16 : x > W / 2 ? 16 : 0, dy = y < H / 2 ? -18 : y > H / 2 ? 30 : 0;
            return <text key={s.name} x={x + dx} y={y + dy} textAnchor={dx < 0 ? "end" : dx > 0 ? "start" : "middle"} fontSize={15} fill={k === i ? "var(--ink)" : "var(--muted)"}>{s.name}</text>;
          })}
          <text x={W / 2} y={H / 2 - 6} textAnchor="middle" fontSize={14} fill="var(--muted)">outside</text>
          <text x={W / 2} y={H / 2 + 18} textAnchor="middle" fontSize={14} fill="var(--muted)">→ inside</text>
        </svg>

        <div className="flex flex-col gap-6">
          <div>
            <p className="text-sm text-muted">Stage {i + 1} of {n}</p>
            <h3 className="mt-1 font-display text-2xl text-ink">{stage.name}</h3>
            <p className="mt-2 leading-relaxed text-ink-2">{stage.text}</p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="stages">
            {stages.map((s, k) => (
              <Press key={s.name}>
                <button type="button" onClick={() => { clock.seek(k + 0.01); clock.setPlaying(false); }}
                  className={`rounded-full px-3 py-1.5 text-sm ring-1 ${k === i ? "bg-accent text-white ring-accent" : "bg-raised text-ink-2 ring-hair"}`}>{s.name}</button>
              </Press>
            ))}
          </div>
          <div>
            <p className="text-sm text-muted">{readout.label}</p>
            <p className="font-display text-5xl tabular-nums text-ink">{stage.temp}{readout.unit}</p>
          </div>
          <ControlBar clock={clock} stepLabel="Next stage" onStep={() => { clock.seek(Math.floor(clock.t) + 1.01); clock.setPlaying(false); }} />
        </div>
      </div>
    </section>
  );
}
