// Chapter 01, Fluid: an earbuds settings screen as the opening scene, then each Fluid part on its own.
import { useState, type ReactNode } from "react";
import { Card, Counter, Display, Draggable, Materialize, Pane, Press, Segmented, Sheet, Surface, Toggle } from "aurora/kit";
import { Chapter, Parts, Specimen } from "./Gallery";

type Mode = "anc" | "adaptive" | "transparency";
const MODES: { value: Mode; label: string }[] = [
  { value: "anc", label: "Noise Control" },
  { value: "adaptive", label: "Adaptive" },
  { value: "transparency", label: "Transparency" },
];
const NOTE: Record<Mode, string> = {
  anc: "Blocks steady sound like engines and air conditioning, so you can listen at a lower volume.",
  adaptive: "Blends noise control and transparency, and turns down sudden loud sounds around you.",
  transparency: "Lets the world in, so you can hear announcements and people nearby.",
};

const Row = ({ children, last }: { children: ReactNode; last?: boolean }) => <div className="px-5 py-3.5" style={last ? undefined : { boxShadow: "inset 0 -1px 0 var(--hair)" }}>{children}</div>;
const button = "kit-focus rounded-xl bg-accent px-5 py-3 text-[15px] font-semibold text-white";
const quiet = "kit-focus rounded-xl px-5 py-3 text-[15px] font-semibold text-accent";
const tint = { background: "color-mix(in srgb, var(--accent) 12%, transparent)" };

function Battery({ label, level }: { label: string; level: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Display size="caption">{label}</Display>
      <div className="text-[30px] font-semibold leading-none tracking-[-0.02em] text-ink"><Counter value={level} format={(n) => `${n}%`} /></div>
      <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: "color-mix(in srgb, var(--ink) 10%, transparent)" }}>
        <div className="h-full rounded-full bg-good" style={{ width: `${level}%` }} />
      </div>
    </div>
  );
}

/** The opening scene: what the parts look like together. */
function Vignette({ onFind }: { onFind: () => void }) {
  const [mode, setMode] = useState<Mode>("adaptive");
  const [aware, setAware] = useState(true);
  const [volume, setVolume] = useState(false);
  const [ear, setEar] = useState(true);
  return (
    <Surface kind="mesh" className="py-14 md:py-24">
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 md:grid-cols-[1fr_minmax(0,500px)] md:px-10">
        <div className="min-w-0">
          <Display size="caption" className="uppercase tracking-[0.06em]">Aero Pro · Settings</Display>
          <Display size="hero" as="p" className="mt-3">Sound, shaped around&nbsp;you.</Display>
          <Display size="body" className="mt-4 max-w-[440px]">Tune how your earbuds listen to the world, check their charge and find them when they go missing.</Display>
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <Card className="grid grid-cols-3 gap-5 p-5">
            <Battery label="Left" level={92} />
            <Battery label="Right" level={88} />
            <Battery label="Case" level={64} />
          </Card>
          <div className="overflow-x-auto"><Segmented label="Listening mode" value={mode} onChange={setMode} options={MODES} /></div>
          <div className="grid min-h-[52px]">
            {MODES.map((m) => <div key={m.value} style={{ gridArea: "1 / 1" }}><Materialize show={m.value === mode}><Display size="body">{NOTE[m.value]}</Display></Materialize></div>)}
          </div>
          <Card>
            <Row><Toggle label="Conversation Awareness" on={aware} onChange={setAware} /></Row>
            <Row><Toggle label="Personalised Volume" on={volume} onChange={setVolume} /></Row>
            <Row last><Toggle label="Automatic Ear Detection" on={ear} onChange={setEar} /></Row>
          </Card>
          <Card onPress={onFind} className="flex items-center justify-between gap-4 p-5">
            <div><Display size="headline" as="p">Last seen at Home</Display><Display size="caption">4 minutes ago · tap to find</Display></div>
            <span className="text-[15px] font-medium text-accent">Locate →</span>
          </Card>
        </div>
      </div>
    </Surface>
  );
}

function Rings() {
  return (
    <svg viewBox="0 0 320 120" className="h-auto w-full" aria-hidden>
      {[52, 34, 18].map((r, i) => <circle key={r} cx="160" cy="60" r={r} fill="var(--accent)" opacity={0.08 + i * 0.07} />)}
      <circle cx="160" cy="60" r="7" fill="var(--accent)" />
      <path d="M20 100 C90 84 120 110 190 92 S280 76 300 84" fill="none" stroke="var(--line)" strokeWidth="1.5" />
    </svg>
  );
}

function SegmentedDemo() {
  const [range, setRange] = useState("week");
  return (
    <div className="flex flex-col items-center gap-4">
      <Segmented label="Range" value={range} onChange={setRange} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]} />
      <Display size="caption">Showing the last {range}</Display>
    </div>
  );
}

function ToggleDemo() {
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  return (
    <Card className="w-full max-w-[360px]">
      <Row><Toggle label="Wi-Fi" on={a} onChange={setA} /></Row>
      <Row last><Toggle label="Bluetooth" on={b} onChange={setB} /></Row>
    </Card>
  );
}

function CounterDemo() {
  const [n, setN] = useState(1284);
  return (
    <Card className="flex w-full max-w-[360px] flex-col items-center gap-4 p-6">
      <div className="text-[52px] font-bold leading-none tracking-[-0.03em] text-ink"><Counter value={n} /></div>
      <div className="flex gap-3">
        <Press><button type="button" className={quiet} style={tint} onClick={() => setN((x) => Math.max(0, x - 137))}>− 137</button></Press>
        <Press><button type="button" className={button} onClick={() => setN((x) => x + 2049)}>+ 2,049</button></Press>
      </div>
    </Card>
  );
}

function CardDemo() {
  const [n, setN] = useState(0);
  return (
    <Card onPress={() => setN((x) => x + 1)} className="flex w-full max-w-[320px] flex-col gap-2 p-6">
      <Display size="caption">Pressable card</Display>
      <Display size="headline" as="p">{n === 0 ? "Press me" : `Pressed ${n} ${n === 1 ? "time" : "times"}`}</Display>
      <Display size="body">It lifts on hover and gives under the pointer.</Display>
    </Card>
  );
}

function PaneDemo() {
  return (
    <div className="relative grid w-full place-items-center gap-3 py-2 sm:grid-cols-3">
      <div aria-hidden className="absolute inset-0 rounded-[18px]" style={{ background: "radial-gradient(circle at 20% 30%, var(--s2), transparent 45%), radial-gradient(circle at 80% 70%, var(--s3), transparent 45%), radial-gradient(circle at 55% 20%, var(--accent), transparent 40%)" }} />
      {(["thin", "regular", "thick"] as const).map((l) => (
        <Pane key={l} level={l} className="relative w-full max-w-[200px] rounded-2xl px-4 py-6 text-center"><span className="text-[15px] font-semibold text-ink">{l}</span></Pane>
      ))}
    </div>
  );
}

function DraggableDemo() {
  const [at, setAt] = useState(0);
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative h-14 w-[256px] rounded-full p-1" style={{ background: "var(--kit-track)" }}>
        {[0, 100, 200].map((x) => <span key={x} aria-hidden className="absolute top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-muted" style={{ left: x + 25 }} />)}
        <Draggable snaps={[0, 100, 200]} bounds={[0, 200]} onSettle={setAt}>
          <div className="h-12 w-12 rounded-full bg-accent" style={{ boxShadow: "0 4px 14px color-mix(in srgb, var(--accent) 45%, transparent)" }} />
        </Draggable>
      </div>
      <Display size="caption">Throw it · resting at {Math.round(at)} px</Display>
    </div>
  );
}

function MaterializeDemo() {
  const [show, setShow] = useState(true);
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="grid h-[76px] w-[280px] place-items-center">
        <Materialize show={show}>
          <Pane level="regular" className="flex items-center gap-3 rounded-2xl px-4 py-3" style={{ boxShadow: "inset 0 1px 0 var(--kit-edge), var(--kit-card-shadow)" }}>
            <span className="h-8 w-8 rounded-full bg-accent" aria-hidden />
            <span className="text-[15px] font-semibold text-ink">AirDrop: 3 photos</span>
          </Pane>
        </Materialize>
      </div>
      <Press><button type="button" className={quiet} style={tint} onClick={() => setShow((s) => !s)}>{show ? "Dismiss" : "Bring it back"}</button></Press>
    </div>
  );
}

export default function Fluid() {
  const [sheet, setSheet] = useState(false);
  const [playing, setPlaying] = useState(false);
  return (
    <Chapter id="fluid">
      <Vignette onFind={() => setSheet(true)} />
      <Parts>
        <Specimen name="Display" purpose="Type with size-specific tracking and line height, for every heading." code={`<Display size="hero">Sound, shaped around you.</Display>\n// size: hero · title · headline · body · caption`}>
          <div className="flex w-full flex-col gap-1.5">
            <Display size="hero" as="p">Hero</Display>
            <Display size="title" as="p">Title</Display>
            <Display size="headline" as="p">Headline</Display>
            <Display size="body">Body, 17px, for reading.</Display>
            <Display size="caption">Caption, 13px, opened a little.</Display>
          </div>
        </Specimen>
        <Specimen name="Segmented" purpose="Two to five choices; the raised thumb slides under the pick on a spring." code={`<Segmented label="Range" value={range} onChange={setRange}\n  options={[{ value: "day", label: "Day" }, …]} />`}><SegmentedDemo /></Specimen>
        <Specimen name="Toggle" purpose="A settings row with a switch you can click, press Space on, or drag." code={`<Toggle label="Wi-Fi" on={on} onChange={setOn} />`}><ToggleDemo /></Specimen>
        <Specimen name="Counter" purpose="Digits roll to the new value in tabular figures, so the width holds." code={`<Counter value={n} format={(n) => n + "%"} />`}><CounterDemo /></Specimen>
        <Specimen name="Card" purpose="A rounded material card; with onPress it is a button that lifts and gives." code={`<Card onPress={() => open()} className="p-6">…</Card>`}><CardDemo /></Specimen>
        <Specimen name="Pane" purpose="Frosted material that blurs what is behind it, solid when asked for less transparency." code={`<Pane level="regular" className="rounded-2xl p-4">…</Pane>\n// level: thin · regular · thick`}><PaneDemo /></Specimen>
        <Specimen name="Draggable" purpose="Something to throw: it rubber-bands past its bounds and coasts to the nearest snap." code={`<Draggable snaps={[0, 100, 200]} bounds={[0, 200]} onSettle={setAt}>…</Draggable>`}><DraggableDemo /></Specimen>
        <Specimen name="Materialize" purpose="Brings content in and out along one path: fade, slight grow, a blur clearing." code={`<Materialize show={open}>…</Materialize>`}><MaterializeDemo /></Specimen>
        <Specimen name="Press" purpose="Shrinks the moment it is pressed, on a snappy spring." code={`<Press><button>…</button></Press>\n// scale defaults to 0.97`}>
          <Press><button type="button" className={button}>Hold me down</button></Press>
        </Specimen>
        <Specimen name="Sheet" purpose="A bottom sheet you can flick between detents, throw down, or close with Esc." code={`<Sheet open={open} onClose={() => setOpen(false)} detents={[0.5, 0.92]}>…</Sheet>`}>
          <Press><button type="button" className={button} onClick={() => setSheet(true)}>Open the sheet</button></Press>
        </Specimen>
        <Specimen wide name={`Surface kind="mesh"`} purpose="The Fluid background: a soft field from the accent and two series colours, drifting slowly. Behind the opening only." code={`<Surface kind="mesh" className="py-24">…opening…</Surface>`}>
          <Surface kind="mesh" className="absolute inset-0" />
        </Specimen>
      </Parts>
      <Sheet open={sheet} onClose={() => { setSheet(false); setPlaying(false); }} detents={[0.55, 0.92]}>
        <div className="mx-auto flex max-w-[560px] flex-col gap-4 pt-1">
          <Display size="title" as="p">Find Aero Pro</Display>
          <Display size="body">Both earbuds are in the case, about 6 m away. Drag this sheet up, flick it down, or press Esc.</Display>
          <Rings />
          <div className="flex flex-wrap gap-3">
            <Press><button type="button" onClick={() => setPlaying(!playing)} className={button}>{playing ? "Stop sound" : "Play sound"}</button></Press>
            <Press><button type="button" className={quiet} style={tint}>Directions</button></Press>
          </div>
        </div>
      </Sheet>
    </Chapter>
  );
}
