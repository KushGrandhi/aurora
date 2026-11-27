// Chapter 05, Shared effects: a sketchbook page as the opening scene, then stepped time, line boil and grain.
import { useRef, useState } from "react";
import { Boil, Grain, Segmented, Toggle, Card, useStepped } from "aurora/kit";
import { Chapter, Parts, Specimen, useNear } from "./Gallery";

const CSS = `
.fx-title { font: 700 clamp(44px, 7vw, 76px)/1.02 'Newsreader Variable', Newsreader, Georgia, serif; letter-spacing: -.01em; margin: 0; color: var(--ink); }
.fx-body { font: 400 18px/1.6 'Newsreader Variable', Newsreader, Georgia, serif; color: var(--ink-2); }
`;

/** A heron drawn in plain strokes: the boil is what makes it feel drawn. */
function Heron({ size = 220 }: { size?: number }) {
  return (
    <svg viewBox="0 0 220 200" width={size} height={(size * 200) / 220} fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="A heron standing in shallow water">
      <path d="M60 170 L70 120 M80 170 L78 122" />
      <path d="M50 120 C40 90 70 70 110 78 C140 84 160 100 150 118 C130 132 90 132 70 122 Z" />
      <path d="M140 92 C150 60 150 40 140 28 C134 20 146 12 156 18 L190 22 L158 30" />
      <path d="M70 100 C90 104 110 104 130 98 M76 110 C96 114 116 114 136 108" strokeWidth="1.4" />
      <path d="M20 176 C60 170 120 182 200 174" strokeWidth="1.6" />
    </svg>
  );
}

/** Letters re-placed by hand every frame. */
function Jittered({ text, fps = 12, amount = 0.6, className }: { text: string; fps?: number; amount?: number; className?: string }) {
  const { jitter } = useStepped(fps, { jitter: amount });
  return (
    <span className={className} aria-label={text}>
      {text.split("").map((ch, i) => {
        const [dx, dy, rot] = jitter(i);
        return <span key={i} aria-hidden style={{ display: "inline-block", whiteSpace: "pre", transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)` }}>{ch}</span>;
      })}
    </span>
  );
}

function Vignette() {
  return (
    <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 md:grid-cols-[1fr_auto] md:px-10">
      <div className="min-w-0">
        <h3 className="fx-title"><Jittered text="Field notes" /></h3>
        <p className="fx-body mt-4 max-w-[46ch]">Six mornings by the river, drawn on the spot. The water came over the stones in a long sheet and the bird stood just below it, waiting.</p>
      </div>
      <div className="justify-self-center"><Boil amount={1.5}><Heron size={260} /></Boil></div>
    </div>
  );
}

function SteppedDemo() {
  const [fps, setFps] = useState("12");
  const { frame } = useStepped(Number(fps));
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="text-[40px] font-semibold text-ink"><Jittered text="on twos" fps={Number(fps)} amount={1.2} /></div>
      <Card className="px-5 py-3 text-center"><span className="font-mono text-[14px] text-ink">frame {frame}</span></Card>
      <Segmented label="Frames per second" value={fps} onChange={setFps} options={["8", "12", "18", "24"].map((f) => ({ value: f, label: `${f} fps` }))} />
    </div>
  );
}

function BoilDemo() {
  const [amount, setAmount] = useState("1.5");
  return (
    <div className="flex flex-col items-center gap-5">
      <Boil amount={Number(amount)}>
        <svg viewBox="0 0 240 80" width="240" height="80" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M20 60 C20 30 50 14 60 40 C70 14 100 30 100 60 Z" />
          <path d="M130 42 C150 22 180 22 196 42 C180 62 150 62 130 42 Z M196 42 L222 28 L222 56 Z" />
          <circle cx="146" cy="38" r="2" fill="var(--ink)" />
        </svg>
      </Boil>
      <Segmented label="Amount" value={amount} onChange={setAmount} options={["0.8", "1.5", "2.5"].map((a) => ({ value: a, label: `${a} px` }))} />
    </div>
  );
}

function GrainDemo({ on, setOn, tone, setTone }: { on: boolean; setOn: (v: boolean) => void; tone: "warm" | "cool" | "mono"; setTone: (t: "warm" | "cool" | "mono") => void }) {
  return (
    <div className="flex w-full max-w-[360px] flex-col items-center gap-5">
      <Card className="w-full"><div className="px-5 py-3.5"><Toggle label="Grain over the page" on={on} onChange={setOn} /></div></Card>
      <Segmented label="Tone" value={tone} onChange={setTone} options={[{ value: "warm", label: "warm" }, { value: "cool", label: "cool" }, { value: "mono", label: "mono" }]} />
    </div>
  );
}

function Body() {
  const ref = useRef<HTMLDivElement>(null);
  const here = useNear(ref, "0px");
  const [on, setOn] = useState(true);
  const [tone, setTone] = useState<"warm" | "cool" | "mono">("warm");
  return (
    <div ref={ref}>
      {/* Grain covers the whole page, so it is on only while this chapter is on screen */}
      {here && on && <Grain tone={tone} opacity={0.06} />}
      <Vignette />
      <Parts>
        <Specimen name="useStepped" purpose="Time that ticks at a frame rate instead of gliding, with a per-frame hand jitter for each piece." code={`const { frame, t, jitter } = useStepped(12, { jitter: 0.5 });\nconst [dx, dy, rot] = jitter(i); // a seed per piece`}><SteppedDemo /></Specimen>
        <Specimen name="Boil" purpose="Hand-drawn line boil: lines wobble as if redrawn each frame. Small things only." code={`<Boil amount={1.5}><svg>…</svg></Boil>`}><BoilDemo /></Specimen>
        <Specimen wide name="Grain" purpose="Soft film grain over the whole page, one canvas however many you add, never above 0.08. It is on now, while you read this chapter." code={`<Grain tone="${tone}" opacity={0.06} />`}>
          <GrainDemo on={on} setOn={setOn} tone={tone} setTone={setTone} />
        </Specimen>
      </Parts>
    </div>
  );
}

export default function Effects() {
  return (
    <Chapter id="effects">
      <style>{CSS}</style>
      <Body />
    </Chapter>
  );
}
