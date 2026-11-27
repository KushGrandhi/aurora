// Demo design for the silent film elements: "How the First Trains Changed Time", a projected explainer built from kit
// parts (Film, TitleCard, Iris, Press, useStepped). elements.spec.ts renders it and saves screenshots for a visual check.
import { useState, type ReactNode } from "react";
import { Film, Iris, Press, TitleCard, useStepped } from "aurora/kit";

// The theatre by night; on the light stage the page around the screens is a printed programme (the screens stay lit).
const CSS = `
.sf { background: var(--page); color: var(--ink); font-family: var(--aurora-body); padding: 40px 16px 72px; }
.sf-col { max-width: 760px; margin: 0 auto; display: grid; gap: 22px; }
.sf-bill { text-align: center; display: grid; gap: 6px; margin-bottom: 6px; }
.sf-bill b { font: 400 12px/1.3 var(--aurora-body); letter-spacing: .32em; text-transform: uppercase; color: var(--ink-2); }
.sf-bill span { font: italic 400 16px/1.4 var(--aurora-body); color: var(--ink-2); }
.sf-rule { height: 0; border-top: 1px solid color-mix(in srgb, var(--ink) 45%, transparent); border-bottom: .5px solid color-mix(in srgb, var(--ink) 45%, transparent); padding-top: 3px; width: 120px; margin: 4px auto 0; }
.sf-reel { text-align: center; font: 400 12px/1.3 var(--aurora-body); letter-spacing: .28em; text-transform: uppercase; color: var(--ink-2); margin: 10px 0 -8px; }
.sf-kicker { font-size: .5em; letter-spacing: .3em; text-transform: uppercase; margin: 0 0 .6em; opacity: .8; }
.sf h1 { font: inherit; font-size: 1.6em; line-height: 1.12; margin: 0; letter-spacing: .06em; text-transform: uppercase; }
.sf-desk { display: flex; justify-content: center; gap: 12px; align-items: center; flex-wrap: wrap; }
.sf-btn { font: 400 13px/1 var(--aurora-body); letter-spacing: .22em; text-transform: uppercase; color: var(--ink); background: transparent;
  border: 1px solid color-mix(in srgb, var(--ink) 55%, transparent); padding: 12px 18px; cursor: pointer; }
.sf-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.sf-note { font: italic 400 14px/1.4 var(--aurora-body); color: var(--ink-2); }
`;

const G = { sky0: "#E4E2DC", sky1: "#9D9B95", far: "#7E7C77", mid: "#5D5B57", near: "#3A3936", deep: "#1E1D1B", lit: "#F4F2EC", stone: "#8C8A84" };

/** A clock face with Roman hours, at (cx, cy), reading h:m. */
function Clock({ cx, cy, r, h, m, label }: { cx: number; cy: number; r: number; h: number; m: number; label?: string }) {
  const hand = (deg: number, len: number, w: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return <line x1={cx} y1={cy} x2={cx + Math.cos(a) * len} y2={cy + Math.sin(a) * len} stroke={G.deep} strokeWidth={w} strokeLinecap="round" />;
  };
  const roman = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 6} fill={G.near} />
      <circle cx={cx} cy={cy} r={r} fill={G.lit} stroke={G.deep} strokeWidth={2} />
      <circle cx={cx} cy={cy} r={r * 0.78} fill="none" stroke={G.stone} strokeWidth={0.8} />
      {roman.map((n, i) => {
        const a = ((i * 30 - 90) * Math.PI) / 180;
        return <text key={n} x={cx + Math.cos(a) * r * 0.86} y={cy + Math.sin(a) * r * 0.86 + r * 0.05} fontSize={r * 0.16} textAnchor="middle" dominantBaseline="middle" fill={G.deep} fontFamily="Georgia, serif">{n}</text>;
      })}
      {hand(((h % 12) + m / 60) * 30, r * 0.48, r * 0.07)}
      {hand(m * 6, r * 0.7, r * 0.045)}
      <circle cx={cx} cy={cy} r={r * 0.06} fill={G.deep} />
      {label && <text x={cx} y={cy + r + 34} fontSize={22} letterSpacing={6} textAnchor="middle" fill={G.lit} fontFamily="Georgia, serif">{label}</text>}
    </g>
  );
}

function Sky({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={G.sky0} /><stop offset="1" stopColor={G.sky1} /></linearGradient>
      <radialGradient id={`${id}-sun`}><stop offset="0" stopColor="#fff" /><stop offset=".35" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${id}-ground`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={G.stone} /><stop offset="1" stopColor={G.near} /></linearGradient>
    </defs>
  );
}

const Picture = ({ label, children }: { label: string; children: ReactNode }) => (
  <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" role="img" aria-label={label} style={{ display: "block", position: "absolute", inset: 0 }}>{children}</svg>
);

/** Reel I: a market square at noon, the sun straight over the clock tower. */
function SunNoon() {
  const houses = [[0, 300, 120], [110, 270, 100], [200, 320, 110], [470, 300, 105], [565, 260, 120], [675, 310, 125]];
  return (
    <Picture label="A market square at noon: the sun stands straight above the town clock, which reads twelve">
      <Sky id="sn" />
      <rect width="800" height="600" fill="url(#sn-sky)" />
      <circle cx="400" cy="70" r="110" fill="url(#sn-sun)" />
      <circle cx="400" cy="70" r="30" fill="#fff" />
      {houses.map(([x, top, w], i) => (
        <g key={i}>
          <path d={`M${x} 460 V${top} L${x + w / 2} ${top - 46} L${x + w} ${top} V460 Z`} fill={i % 2 ? G.mid : G.far} />
          {[0, 1].map((k) => <rect key={k} x={x + 18 + k * (w - 52)} y={top + 30} width={16} height={24} fill={G.sky0} opacity=".55" />)}
          {[0, 1].map((k) => <rect key={k} x={x + 18 + k * (w - 52)} y={top + 82} width={16} height={24} fill={G.sky0} opacity=".45" />)}
        </g>
      ))}
      <path d="M352 460 V200 L400 120 L448 200 V460 Z" fill={G.near} />
      <rect x="392" y="96" width="16" height="30" fill={G.near} />
      <Clock cx={400} cy={238} r={34} h={12} m={0} />
      <rect x="384" y="380" width="32" height="80" fill={G.deep} />
      <rect y="460" width="800" height="140" fill="url(#sn-ground)" />
      {Array.from({ length: 9 }, (_, i) => <line key={i} x1={400 + (i - 4) * 40} y1="460" x2={400 + (i - 4) * 210} y2="600" stroke={G.mid} strokeWidth="1" opacity=".6" />)}
      {[480, 505, 535, 570].map((y, i) => <line key={y} x1="0" y1={y} x2="800" y2={y} stroke={G.mid} strokeWidth={0.8 + i * 0.3} opacity=".5" />)}
      {/* the noon shadow: short, straight below the tower */}
      <ellipse cx="400" cy="466" rx="58" ry="7" fill={G.deep} opacity=".55" />
      {[[214, 1], [612, 0.9], [300, 1.15]].map(([x, s], i) => (
        <g key={i} transform={`translate(${x} ${470 + (s - 1) * 120}) scale(${s})`} fill={G.deep}>
          <rect x="-7" y="-58" width="14" height="40" /><rect x="-10" y="-74" width="20" height="5" /><rect x="-6" y="-88" width="12" height="15" />
          <circle cy="-64" r="7" /><rect x="-6" y="-20" width="5" height="20" /><rect x="1" y="-20" width="5" height="20" />
        </g>
      ))}
    </Picture>
  );
}

/** Before the cut: two towns, two noons. */
function TwoTowns() {
  return (
    <Picture label="Split screen: the London clock reads twelve while the Bristol clock reads ten to twelve">
      <Sky id="tt" />
      <rect width="800" height="600" fill="url(#tt-sky)" />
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
        const k = (frame + i * 9) % 45, t = k / 45;
        return <circle key={i} cx={218 - t * 150} cy={262 - t * 190} r={18 + t * 46} opacity={0.75 * (1 - t)} />;
      })}
    </g>
  );
}

/** After the cut: one station clock for the whole line, and the train that keeps it. */
function RailwayTime() {
  return (
    <Picture label="A station platform: a steam train waits under one great clock marked Railway Time, reading twelve">
      <Sky id="rt" />
      <rect width="800" height="600" fill="url(#rt-sky)" />
      <path d="M0 120 L400 40 L800 120 V140 H0 Z" fill={G.near} />
      {[60, 220, 380, 540, 700].map((x) => <rect key={x} x={x} y="120" width="12" height="320" fill={G.mid} />)}
      <line x1="620" y1="140" x2="620" y2="170" stroke={G.deep} strokeWidth="4" />
      <Clock cx={620} cy={240} r={70} h={12} m={0} />
      <text x="620" y="345" fontSize="18" letterSpacing="5" textAnchor="middle" fill={G.deep} fontFamily="Georgia, serif">RAILWAY TIME</text>
      <rect y="440" width="800" height="160" fill="url(#rt-ground)" />
      <Smoke />
      <g fill={G.deep}>
        <rect x="200" y="262" width="36" height="70" />
        <rect x="190" y="252" width="56" height="14" />
        <rect x="120" y="330" width="300" height="86" rx="40" />
        <rect x="380" y="282" width="110" height="134" />
        <rect x="372" y="272" width="126" height="16" />
        <rect x="90" y="400" width="420" height="26" />
        <path d="M90 426 L60 456 H110 Z" />
      </g>
      <rect x="400" y="300" width="34" height="40" fill={G.sky0} opacity=".7" />
      {[160, 260, 360, 460].map((x) => (
        <g key={x}>
          <circle cx={x} cy="440" r="34" fill={G.near} stroke={G.deep} strokeWidth="6" />
          {[0, 45, 90, 135].map((a) => <line key={a} x1={x} y1="440" x2={x + Math.cos((a * Math.PI) / 180) * 30} y2={440 + Math.sin((a * Math.PI) / 180) * 30} stroke={G.deep} strokeWidth="4" transform={`rotate(0 ${x} 440)`} />)}
          {[0, 45, 90, 135].map((a) => <line key={-a - 1} x1={x} y1="440" x2={x - Math.cos((a * Math.PI) / 180) * 30} y2={440 - Math.sin((a * Math.PI) / 180) * 30} stroke={G.deep} strokeWidth="4" />)}
        </g>
      ))}
      <rect x="0" y="474" width="800" height="8" fill={G.deep} />
      {Array.from({ length: 14 }, (_, i) => <rect key={i} x={i * 60} y="482" width="34" height="10" fill={G.near} />)}
    </Picture>
  );
}

/** A picture fills the gate behind its own 4:3 box (the gate keeps at least 4:3, so the picture always has room). */
const Shot = ({ children, scene }: { children: ReactNode; scene?: string }) => <div data-scene={scene} style={{ position: "relative", aspectRatio: "4 / 3", width: "100%" }}>{children}</div>;

export default function App() {
  const [scene, setScene] = useState<"before" | "after">("before");
  const [open, setOpen] = useState(true);
  const cut = () => setOpen(false);
  return (
    <div className="sf">
      <style>{CSS}</style>
      <div className="sf-col">
        <div className="sf-bill">
          <b>The Lantern Theatre presents</b>
          <span>a picture in three reels, with piano accompaniment</span>
          <div className="sf-rule" />
        </div>
        <Film tint="silver">
          <TitleCard frame="deco">
            <p className="sf-kicker">Reel the first</p>
            <h1>How the First Trains Changed Time</h1>
          </TitleCard>
        </Film>
        <p className="sf-reel">I · Sun time</p>
        <Film tint="sepia"><Shot><SunNoon /></Shot></Film>
        <Film tint="sepia">
          <TitleCard frame="plain">Before the railway, every town set its clocks by the sun. Noon was when it stood highest.</TitleCard>
        </Film>
        <p className="sf-reel">II · Two noons</p>
        <Film tint="amber">
          <Iris open={open} at={["50%", "42%"]} onSettle={(o) => { if (!o) { setScene((s) => (s === "before" ? "after" : "before")); setOpen(true); } }}>
            {scene === "before" ? <Shot scene="before"><TwoTowns /></Shot> : <Shot scene="after"><RailwayTime /></Shot>}
          </Iris>
        </Film>
        <div className="sf-desk">
          <Press><button id="next-scene" className="sf-btn" onClick={cut}>{scene === "before" ? "▸ Cut to the railway" : "◂ Back to two towns"}</button></Press>
          <span className="sf-note">{scene === "before" ? "Bristol ran ten minutes behind London." : "One clock for the whole line."}</span>
        </div>
        <Film tint="silver">
          <TitleCard frame="ornate">So the railways set every clock by Greenwich, and the whole country kept one time.</TitleCard>
        </Film>
      </div>
    </div>
  );
}
