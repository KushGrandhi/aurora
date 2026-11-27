import { useLayoutEffect, useRef, useState, type JSX, type ReactNode } from "react";

// The silent film's intertitle card (and the CSS the film parts share): real text, centred in period type, inside a
// line, deco or nouveau frame drawn in SVG from the card's measured size.

const STYLE_ID = "kit-film-style";
const PERIOD = "'Newsreader Variable', 'Newsreader', Georgia, serif"; // always installed: a period-feeling text serif
const CSS = `
.kit-film { background: #0A0908; padding: clamp(10px, 3.2%, 28px); }
.kit-film-weave { will-change: transform; }
.kit-film-gate { position: relative; display: grid; grid-template: 1fr / minmax(0, 1fr); background: #0A0908; clip-path: inset(0 round 3% / 4%); }
.kit-film-gate[data-aspect="4:3"] { aspect-ratio: 4 / 3; }
.kit-film-gate > * { grid-area: 1 / 1; min-width: 0; align-self: stretch; justify-self: stretch; }
.kit-iris { position: relative; background: #0A0908; display: grid; }
.kit-iris-clip { position: relative; min-width: 0; }
.kit-iris-edge { position: absolute; inset: 0; pointer-events: none; }
.kit-tc { --tc-bg: #0A0908; --tc-ink: #ECE6D6; --tc-ink-2: #9C968A; --tc-rule: #CFC7B2; position: relative; container-type: inline-size; box-sizing: border-box;
  aspect-ratio: 4 / 3; display: grid; place-items: center; background: var(--tc-bg); color: var(--tc-ink); text-align: center;
  padding: calc(6% + 30px) calc(6% + 26px); font-family: var(--kit-tc-face, ${PERIOD}); }
html:not(.dark) .kit-tc:not(.kit-film .kit-tc) { --tc-bg: #EDE3CC; --tc-ink: #1B1712; --tc-ink-2: #5E5242; --tc-rule: #6B5A3E; }
.kit-tc-frame { position: absolute; inset: 0; pointer-events: none; color: var(--tc-rule); overflow: visible; }
.kit-tc-text { position: relative; max-width: max(60cqw, min(100%, 16rem)); font-size: clamp(17px, 4.4cqw, 40px); line-height: 1.3; letter-spacing: .03em;
  text-wrap: balance; overflow-wrap: anywhere; hyphens: manual; }
.kit-tc-text > :first-child { margin-top: 0; } .kit-tc-text > :last-child { margin-bottom: 0; }
.kit-tc-text p { margin: 0 0 .6em; }
`;

export function ensureFilmCss() {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

/** The view's display face when it names one, else Newsreader (aurora's house display face is a modern sans). */
function face(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const cs = getComputedStyle(document.documentElement);
  const d = cs.getPropertyValue("--aurora-display").trim(), b = cs.getPropertyValue("--aurora-body").trim();
  return d && d !== b ? `var(--aurora-display)` : undefined;
}

type Pt = [number, number];
const pts = (p: Pt[]) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")} Z`;

/** A rectangle inset `d`, its four corners shaped by `corner` (offsets from the corner, from the side edge to the top). */
function framed(w: number, h: number, d: number, corner: Pt[]): string {
  const rev = [...corner].reverse();
  return pts([
    ...corner.map(([a, b]): Pt => [d + a, d + b]),
    ...rev.map(([a, b]): Pt => [w - d - a, d + b]),
    ...corner.map(([a, b]): Pt => [w - d - a, h - d - b]),
    ...rev.map(([a, b]): Pt => [d + a, h - d - b]),
  ]);
}

/** One flourish per corner, drawn for the top-left and mirrored into the others about the inner rule. */
function corners(w: number, h: number, i: number, path: string) {
  return ([[1, 1, i, i], [-1, 1, w - i, i], [-1, -1, w - i, h - i], [1, -1, i, h - i]] as const).map(([sx, sy, x, y], k) => (
    <path key={k} d={path} transform={`translate(${x} ${y}) scale(${sx} ${sy})`} fill="none" stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" />
  ));
}

function Frame({ kind, w, h }: { kind: "plain" | "deco" | "ornate"; w: number; h: number }) {
  const m = Math.max(10, Math.round(Math.min(w, h) * 0.05)), i = m + 8; // outer rule, inner hairline 8 px inside
  const k = Math.max(6, Math.round(m * 0.45));
  const step: Pt[] = kind === "deco" ? [[0, 2 * k], [k, 2 * k], [k, k], [2 * k, k], [2 * k, 0]] : [[0, 0]];
  const inner: Pt[] = kind === "deco" ? [[0, k], [k * 0.5, k], [k * 0.5, k * 0.5], [k, k * 0.5], [k, 0]] : [[0, 0]];
  const cx = w / 2;
  return (
    <svg className="kit-tc-frame" width={w} height={h} aria-hidden="true">
      <path data-kit-tc-rule="outer" d={framed(w, h, m, step)} fill="none" stroke="currentColor" strokeWidth={kind === "ornate" ? 1.5 : 2} />
      <path data-kit-tc-rule="inner" d={framed(w, h, i, inner)} fill="none" stroke="currentColor" strokeWidth={0.5} />
      {kind === "deco" && (
        <g fill="none" stroke="currentColor" strokeWidth={1}>
          {/* a sunburst fan hung from the top rule, a lozenge on the bottom one, speed lines either side */}
          {[-60, -40, -20, 0, 20, 40, 60].map((a) => { const r = (a * Math.PI) / 180, L = a % 40 ? 12 : 18; return <line key={a} x1={cx} y1={i} x2={cx + Math.sin(r) * L} y2={i + Math.cos(r) * L} />; })}
          <path d={`M${cx - 5} ${h - i} L${cx} ${h - i - 6} L${cx + 5} ${h - i} L${cx} ${h - i + 6} Z`} fill="currentColor" stroke="none" />
          {[1, -1].map((sx) => [4, 8].map((dy) => <line key={`${sx}${dy}`} x1={cx + sx * 28} y1={i + dy} x2={cx + sx * Math.min(110, w * 0.16)} y2={i + dy} />))}
          {[1, -1].map((sx) => [4, 8].map((dy) => <line key={`b${sx}${dy}`} x1={cx + sx * 14} y1={h - i - dy} x2={cx + sx * Math.min(90, w * 0.12)} y2={h - i - dy} />))}
          {corners(w, h, i, `M${k * 1.6} ${k * 1.6} m-3 0 l3 -3 l3 3 l-3 3 Z`)}
        </g>
      )}
      {kind === "ornate" && (
        <g>
          {/* nouveau: whiplash curls in the corners, a small lozenge with tendrils at the top and bottom centre */}
          {corners(w, h, i, "M46 4 C24 4 12 10 12 24 C12 33 21 35 25 29 C28 24 23 19 18 21 M4 46 C4 26 9 13 22 9")}
          {corners(w, h, i, "M31 31 m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0")}
          {[i, h - i].map((y, n) => (
            <g key={y} transform={`translate(${cx} ${y}) scale(1 ${n ? -1 : 1})`} fill="none" stroke="currentColor" strokeWidth={1}>
              <path d="M-6 6 L0 0 L6 6 L0 12 Z" fill="currentColor" stroke="none" />
              <path d="M-10 6 C-22 6 -26 14 -40 10 C-48 8 -52 3 -60 4 M10 6 C22 6 26 14 40 10 C48 8 52 3 60 4" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

/**
 * An intertitle: light lettering on black, centred, set in the view's display face (Newsreader when it names none),
 * inside a frame drawn in SVG: `plain` (a 2 px rule inset 5% with a hairline 8 px inside), `deco` (stepped corners,
 * a sunburst and speed lines) or `ornate` (nouveau curls). Fills a Film's gate, or keeps 4:3 on its own; grows taller
 * for long text rather than clipping it. Outside a Film on the light stage it prints dark on cream.
 */
export function TitleCard({ children, frame = "plain" }: { children: ReactNode; frame?: "deco" | "plain" | "ornate" }): JSX.Element {
  ensureFilmCss();
  const kind = frame === "deco" || frame === "ornate" ? frame : "plain";
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number] | null>(null);
  const [font, setFont] = useState<string | undefined>(undefined);
  useLayoutEffect(() => {
    setFont(face());
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize((s) => { const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight); return s && s[0] === w && s[1] === h ? s : [w, h]; });
    measure();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : undefined;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  return (
    <div ref={ref} data-kit-title-card={kind} className="kit-tc" style={font ? { ["--kit-tc-face" as string]: font } : undefined}>
      {size && size[0] > 0 && <Frame kind={kind} w={size[0]} h={size[1]} />}
      <div className="kit-tc-text">{children}</div>
    </div>
  );
}
