// Demo design for the Fluid elements: an earbuds settings screen built only from kit parts (Display, Segmented, Toggle,
// Sheet, Counter, Card, Pane, Press, mesh Surface). elements.spec.ts renders it and saves screenshots for a visual check.
import { useState, type ReactNode } from "react";
import { Card, Counter, Display, Materialize, Press, Segmented, Sheet, Stagger, Surface, Toggle } from "aurora/kit";

type Mode = "anc" | "adaptive" | "transparency";
const MODES: { value: Mode; label: string }[] = [
  { value: "anc", label: "Noise Control" },
  { value: "adaptive", label: "Adaptive" },
  { value: "transparency", label: "Transparency" },
];
const MODE_NOTE: Record<Mode, string> = {
  anc: "Blocks steady sound like engines and air conditioning, so you can listen at a lower volume.",
  adaptive: "Blends noise control and transparency, and turns down sudden loud sounds around you.",
  transparency: "Lets the world in, so you can hear announcements and people nearby.",
};
const LISTENING = { week: 1284, month: 5317 } as const;

function Battery({ label, level }: { label: string; level: number }) {
  return (
    <div className="flex flex-col gap-2">
      <Display size="caption">{label}</Display>
      <div className="text-[34px] font-semibold leading-none tracking-[-0.02em] text-ink"><Counter value={level} format={(n) => `${n}%`} /></div>
      <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: "color-mix(in srgb, var(--ink) 10%, transparent)" }}>
        <div className="h-full rounded-full" style={{ width: `${level}%`, background: level < 20 ? "var(--bad)" : "color-mix(in srgb, var(--good) 55%, #4cd964)" }} />
      </div>
    </div>
  );
}

function Row({ children, last }: { children: ReactNode; last?: boolean }) {
  return <div className="px-5 py-3.5" style={last ? undefined : { boxShadow: "inset 0 -1px 0 var(--hair)" }}>{children}</div>;
}

function Rings() {
  // where the earbuds were last seen: a quiet locator drawing, not an empty map box
  return (
    <svg viewBox="0 0 320 140" className="h-auto w-full" aria-hidden>
      {[56, 38, 20].map((r, i) => <circle key={r} cx="160" cy="70" r={r} fill="var(--accent)" opacity={0.08 + i * 0.07} />)}
      <circle cx="160" cy="70" r="7" fill="var(--accent)" />
      <path d="M20 112 C90 96 120 122 190 104 S280 88 300 96" fill="none" stroke="var(--line)" strokeWidth="1.5" />
      <path d="M40 30 L120 46 L130 92" fill="none" stroke="var(--line)" strokeWidth="1.5" />
    </svg>
  );
}

export default function App() {
  const [mode, setMode] = useState<Mode>("adaptive");
  const [range, setRange] = useState<"week" | "month">("week");
  const [aware, setAware] = useState(true);
  const [volume, setVolume] = useState(false);
  const [ear, setEar] = useState(true);
  const [find, setFind] = useState(false);
  const [playing, setPlaying] = useState(false);

  return (
    <div id="fluid" className="relative bg-page text-ink" style={{ minHeight: 1200 }}>
      <Surface kind="mesh" className="pb-12 pt-16 md:pb-20 md:pt-28">
        <div className="mx-auto max-w-[680px] px-4 md:px-0">
          <Stagger spring="gentle">
            <Display size="caption" className="mb-3 uppercase tracking-[0.06em]">Aero Pro · Settings</Display>
            <Display size="hero">Sound, shaped around&nbsp;you.</Display>
            <Display size="body" className="mt-4 max-w-[520px]">Tune how your earbuds listen to the world, check their charge and find them when they go missing.</Display>
          </Stagger>
        </div>
      </Surface>

      <div className="mx-auto flex max-w-[680px] flex-col gap-14 px-4 pb-24 md:gap-24 md:px-0">
        <Card className="p-6">
          <div className="grid grid-cols-3 gap-5">
            <Battery label="Left" level={92} />
            <Battery label="Right" level={88} />
            <Battery label="Case" level={64} />
          </div>
        </Card>

        <section className="flex flex-col gap-4">
          <Display size="headline">Listening mode</Display>
          <div className="overflow-x-auto"><Segmented label="Listening mode" value={mode} onChange={setMode} options={MODES} /></div>
          <div className="grid min-h-[52px]">
            {MODES.map((m) => <div key={m.value} style={{ gridArea: "1 / 1" }}><Materialize show={m.value === mode}><Display size="body">{MODE_NOTE[m.value]}</Display></Materialize></div>)}
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <Display size="headline">Hearing</Display>
          <Card>
            <Row><Toggle label="Conversation Awareness" on={aware} onChange={setAware} /></Row>
            <Row><Toggle label="Personalised Volume" on={volume} onChange={setVolume} /></Row>
            <Row last><Toggle label="Automatic Ear Detection" on={ear} onChange={setEar} /></Row>
          </Card>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <Card className="flex h-full flex-col gap-4 p-6">
            <div className="flex items-center justify-between gap-3">
              <Display size="caption">Listening time</Display>
              <Segmented label="Range" value={range} onChange={setRange} options={[{ value: "week", label: "Week" }, { value: "month", label: "Month" }]} />
            </div>
            <div className="text-[56px] font-bold leading-none tracking-[-0.03em] text-ink"><Counter value={LISTENING[range]} /> <span className="text-[22px] font-semibold tracking-[-0.01em] text-ink-2">min</span></div>
            <Display size="caption">About {Math.round(LISTENING[range] / (range === "week" ? 7 : 30))} minutes a day, mostly on your commute.</Display>
          </Card>
          <Card onPress={() => setFind(true)} className="flex h-full flex-col gap-3 p-6">
            <Display size="caption">Find My</Display>
            <Display size="headline" as="p">Last seen at Home</Display>
            <Display size="body">4 minutes ago, in the living room. Tap to play a sound or get directions.</Display>
            <span className="mt-auto text-[15px] font-medium text-accent">Locate →</span>
          </Card>
        </section>
      </div>

      <Sheet open={find} onClose={() => { setFind(false); setPlaying(false); }} detents={[0.55, 0.92]}>
        <div className="mx-auto flex max-w-[560px] flex-col gap-4 pt-1">
          <Display size="title">Find Aero Pro</Display>
          <Display size="body">Both earbuds are in the case, about 6 m away. Last connected to this phone 4 minutes ago.</Display>
          <Rings />
          <div className="flex flex-wrap gap-3">
            <Press><button id="play" type="button" onClick={() => setPlaying(!playing)} className="kit-focus rounded-xl bg-accent px-5 py-3 text-[15px] font-semibold text-white">{playing ? "Stop sound" : "Play sound"}</button></Press>
            <Press><button type="button" className="kit-focus rounded-xl px-5 py-3 text-[15px] font-semibold text-accent" style={{ background: "color-mix(in srgb, var(--accent) 12%, transparent)" }}>Directions</button></Press>
          </div>
          <Display size="caption">Sound plays at full volume and gets louder over two minutes.</Display>
        </div>
      </Sheet>
    </div>
  );
}
