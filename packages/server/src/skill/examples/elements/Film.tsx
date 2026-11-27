// Chapter 04, Film: "How the first trains changed time" as the opening programme, then each film part on its own.
import { useState, type ReactNode } from "react";
import { Film as Gate, Iris, Press, Segmented, TitleCard, useStepped } from "aurora/kit";
import { Chapter, Code } from "./Gallery";

// The theatre by night; by day the page around the screens is a printed programme (the screens stay lit).
const CSS = `
.sf-col { max-width: 760px; margin: 0 auto; display: grid; gap: 22px; padding: 8px 16px 0; }
.sf-bill { text-align: center; display: grid; gap: 6px; }
.sf-bill b { font: 400 12px/1.3 var(--aurora-body); letter-spacing: .32em; text-transform: uppercase; color: var(--ink-2); }
.sf-bill span, .sf-note { font: italic 400 16px/1.4 'Newsreader Variable', Newsreader, Georgia, serif; color: var(--ink-2); }
.sf-reel { text-align: center; font: 400 12px/1.3 var(--aurora-body); letter-spacing: .28em; text-transform: uppercase; color: var(--ink-2); margin: 8px 0 -8px; }
.sf-kicker { font-size: .5em; letter-spacing: .3em; text-transform: uppercase; margin: 0 0 .6em; opacity: .8; }
.sf-title { font: inherit; font-size: 1.6em; line-height: 1.12; margin: 0; letter-spacing: .06em; text-transform: uppercase; }
.sf-btn { font: 400 13px/1 var(--aurora-body); letter-spacing: .22em; text-transform: uppercase; color: var(--ink); background: transparent; border: 1px solid color-mix(in srgb, var(--ink) 55%, transparent); padding: 12px 18px; cursor: pointer; }
.sf-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
`;
const G = { sky0: "#E4E2DC", sky1: "#9D9B95", far: "#7E7C77", mid: "#5D5B57", near: "#3A3936", deep: "#1E1D1B", lit: "#F4F2EC", stone: "#8C8A84" };
const ROMAN = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];

function Clock({ cx, cy, r, h, m, label }: { cx: number; cy: number; r: number; h: number; m: number; label?: string }) {
  const hand = (deg: number, len: number, w: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return <line x1={cx} y1={cy} x2={cx + Math.cos(a) * len} y2={cy + Math.sin(a) * len} stroke={G.deep} strokeWidth={w} strokeLinecap="round" />;
  };
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 6} fill={G.near} />
      <circle cx={cx} cy={cy} r={r} fill={G.lit} stroke={G.deep} strokeWidth={2} />
      {ROMAN.map((n, i) => {
        const a = ((i * 30 - 90) * Math.PI) / 180;
        return <text key={n} x={cx + Math.cos(a) * r * 0.82} y={cy + Math.sin(a) * r * 0.82 + r * 0.05} fontSize={r * 0.16} textAnchor="middle" dominantBaseline="middle" fill={G.deep} fontFamily="Georgia, serif">{n}</text>;
      })}
      {hand(((h % 12) + m / 60) * 30, r * 0.48, r * 0.07)}
      {hand(m * 6, r * 0.7, r * 0.045)}
      <circle cx={cx} cy={cy} r={r * 0.06} fill={G.deep} />
      {label && <text x={cx} y={cy + r + 34} fontSize={22} letterSpacing={6} textAnchor="middle" fill={G.lit} fontFamily="Georgia, serif">{label}</text>}
    </g>
  );
}

const Picture = ({ label, id, children }: { label: string; id: string; children: ReactNode }) => (
  <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" role="img" aria-label={label} style={{ display: "block", position: "absolute", inset: 0 }}>
    <defs>
      <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={G.sky0} /><stop offset="1" stopColor={G.sky1} /></linearGradient>
      <linearGradient id={`${id}-ground`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={G.stone} /><stop offset="1" stopColor={G.near} /></linearGradient>
    </defs>
    <rect width="800" height="600" fill={`url(#${id}-sky)`} />
    {children}
  </svg>
);

/** A picture fills its gate behind its own 4:3 box. */
const Shot = ({ children, scene }: { children: ReactNode; scene?: string }) => <div data-scene={scene} style={{ position: "relative", aspectRatio: "4 / 3", width: "100%" }}>{children}</div>;

function Tower({ id }: { id: string }) {
  return (
    <Picture id={id} label="A town square at noon: the sun stands over the clock tower, which reads twelve">
      <circle cx="400" cy="70" r="34" fill="#fff" />
      {[[40, 300, 140], [190, 330, 120], [500, 310, 120], [640, 280, 130]].map(([x, top, w], i) => <path key={i} d={`M${x} 460 V${top} L${x + w / 2} ${top - 46} L${x + w} ${top} V460 Z`} fill={i % 2 ? G.mid : G.far} />)}
      <path d="M352 460 V200 L400 120 L448 200 V460 Z" fill={G.near} />
      <Clock cx={400} cy={238} r={34} h={12} m={0} />
      <rect y="460" width="800" height="140" fill={`url(#${id}-ground)`} />
      <ellipse cx="400" cy="466" rx="58" ry="7" fill={G.deep} opacity=".55" />
    </Picture>
  );
}

function TwoTowns() {
  return (
    <Picture id="tt" label="Split screen: the London clock reads twelve while the Bristol clock reads ten to twelve">
      <path d="M0 470 V330 L60 300 V250 L90 250 V300 L170 330 L240 290 L320 330 L399 300 V470 Z" fill={G.far} />
      <path d="M401 470 V320 L470 280 L520 300 V240 L560 210 L600 240 V300 L680 330 L800 300 V470 Z" fill={G.mid} />
      <Clock cx={200} cy={250} r={92} h={12} m={0} label="LONDON" />
      <Clock cx={600} cy={250} r={92} h={11} m={50} label="BRISTOL" />
      <rect y="470" width="800" height="130" fill="url(#tt-ground)" />
      <rect x="396" width="8" height="600" fill={G.deep} />
    </Picture>
  );
}

/** Smoke from the funnel, rising in held 18 fps steps. */
function Smoke() {
  const { frame } = useStepped(18);
  return (
    <g fill={G.lit}>
      {[0, 1, 2, 3, 4].map((i) => {
        const t = ((frame + i * 9) % 45) / 45;
        return <circle key={i} cx={218 - t * 150} cy={262 - t * 190} r={18 + t * 46} opacity={0.75 * (1 - t)} />;
      })}
    </g>
  );
}

function RailwayTime() {
  return (
    <Picture id="rt" label="A station platform: a steam train waits under one great clock marked Railway Time, reading twelve">
      <path d="M0 120 L400 40 L800 120 V140 H0 Z" fill={G.near} />
      {[60, 220, 380, 540, 700].map((x) => <rect key={x} x={x} y="120" width="12" height="320" fill={G.mid} />)}
      <Clock cx={620} cy={240} r={70} h={12} m={0} />
      <text x="620" y="345" fontSize="18" letterSpacing="5" textAnchor="middle" fill={G.deep} fontFamily="Georgia, serif">RAILWAY TIME</text>
      <rect y="440" width="800" height="160" fill="url(#rt-ground)" />
      <Smoke />
      <g fill={G.deep}>
        <rect x="200" y="262" width="36" height="70" /><rect x="190" y="252" width="56" height="14" />
        <rect x="120" y="330" width="300" height="86" rx="40" /><rect x="380" y="282" width="110" height="134" />
        <rect x="372" y="272" width="126" height="16" /><rect x="90" y="400" width="420" height="26" />
      </g>
      {[160, 260, 360, 460].map((x) => <circle key={x} cx={x} cy="440" r="34" fill={G.near} stroke={G.deep} strokeWidth="6" />)}
      <rect x="0" y="474" width="800" height="8" fill={G.deep} />
    </Picture>
  );
}

function Programme() {
  const [scene, setScene] = useState<"before" | "after">("before");
  const [open, setOpen] = useState(true);
  return (
    <div className="sf-col">
      <div className="sf-bill"><b>The Lantern Theatre presents</b><span>a picture in two reels, with piano accompaniment</span></div>
      <Gate tint="silver">
        <TitleCard frame="deco"><p className="sf-kicker">Reel the first</p><p className="sf-title">How the First Trains Changed Time</p></TitleCard>
      </Gate>
      <p className="sf-reel">Two noons</p>
      <Gate tint="amber">
        <Iris open={open} at={["50%", "42%"]} onSettle={(o) => { if (!o) { setScene((s) => (s === "before" ? "after" : "before")); setOpen(true); } }}>
          {scene === "before" ? <Shot scene="before"><TwoTowns /></Shot> : <Shot scene="after"><RailwayTime /></Shot>}
        </Iris>
      </Gate>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Press><button type="button" className="sf-btn" onClick={() => setOpen(false)}>{scene === "before" ? "▸ Cut to the railway" : "◂ Back to two towns"}</button></Press>
        <span className="sf-note">{scene === "before" ? "Bristol ran ten minutes behind London." : "One clock for the whole line."}</span>
      </div>
      <Gate tint="silver"><TitleCard frame="ornate">So the railways set every clock by Greenwich, and the whole country kept one time.</TitleCard></Gate>
    </div>
  );
}

type Tint = "silver" | "sepia" | "cyan" | "amber" | "rose";
const TINTS: { value: Tint; label: string }[] = ["silver", "sepia", "cyan", "amber", "rose"].map((t) => ({ value: t as Tint, label: t }));

function Part({ name, purpose, code, children, control }: { name: string; purpose: string; code: string; children: ReactNode; control?: ReactNode }) {
  return (
    <article data-specimen={name} className="min-w-0">
      {children}
      {control && <div className="mt-4 flex justify-center overflow-x-auto">{control}</div>}
      <h3 className="g-name mt-5 text-ink">{name}</h3>
      <p className="mt-1 text-[15px] leading-[1.5] text-ink-2">{purpose}</p>
      <Code text={code} />
    </article>
  );
}

function Parts() {
  const [tint, setTint] = useState<Tint>("sepia");
  const [frame, setFrame] = useState<"plain" | "deco" | "ornate">("deco");
  const [open, setOpen] = useState(true);
  return (
    <div className="mx-auto grid max-w-[1200px] gap-x-8 gap-y-14 px-4 pb-24 pt-20 md:px-10 md:pb-32 lg:grid-cols-3">
      <Part name="Film" purpose="The projector over its children: a 4:3 gate, weave, flicker, vignette, dust and one shared grain." code={`<Film tint="${tint}">…picture or card…</Film>\n// tint: silver · sepia · cyan · amber · rose`}
        control={<Segmented label="Tint" value={tint} onChange={setTint} options={TINTS} />}>
        <Gate tint={tint}><Shot><Tower id="tw" /></Shot></Gate>
      </Part>
      <Part name="TitleCard" purpose="An intertitle: light lettering on black in a frame drawn from its size. Eighteen words at most." code={`<Film><TitleCard frame="${frame}">Before the railway, every town kept its own noon.</TitleCard></Film>`}
        control={<Segmented label="Frame" value={frame} onChange={setFrame} options={[{ value: "plain", label: "plain" }, { value: "deco", label: "deco" }, { value: "ornate", label: "ornate" }]} />}>
        <Gate><TitleCard frame={frame}>Before the railway, every town kept its own noon.</TitleCard></Gate>
      </Part>
      <Part name="Iris" purpose="An iris out to black and back in, in held steps; swap the scene while it is closed." code={`<Iris open={open} at={["50%", "40%"]} onSettle={(o) => …}>scene</Iris>`}
        control={<Press><button type="button" className="sf-btn" onClick={() => setOpen((o) => !o)}>{open ? "Iris out" : "Iris in"}</button></Press>}>
        <Gate tint="cyan"><Iris open={open} at={["50%", "40%"]}><Shot><Tower id="ir" /></Shot></Iris></Gate>
      </Part>
    </div>
  );
}

export default function Film() {
  return (
    <Chapter id="film">
      <style>{CSS}</style>
      <Programme />
      <Parts />
    </Chapter>
  );
}
