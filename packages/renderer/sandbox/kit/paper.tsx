import { Children, createContext, isValidElement, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type JSX, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { mulberry32, onStep, useStepped } from "./effects.tsx";
import { SPRINGS, physical } from "./fluid.ts";

// Paper cut-out: pieces with a seeded cut, torn or deckled edge (an SVG path in CSS px from the measured box), one
// shared fibre texture per page, a contact shadow that grows with depth, multiplane parallax and puppet pins.

export type Edge = "torn" | "cut" | "deckle";
export type Shape = "rect" | "round";

// ---- the edge (pure) ----------------------------------------------------------------------------------------------

const AMP: Record<"torn" | "deckle", number> = { torn: 5, deckle: 1.6 };
const STEP: Record<"torn" | "deckle", number> = { torn: 3, deckle: 2 };
const f2 = (v: number) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);
const toPath = (pts: [number, number][]) => "M" + pts.map(([x, y]) => `${f2(x)} ${f2(y)}`).join("L") + "Z";

/** Smooth periodic 1D value noise on [0, n): n random keys in −1..1, smoothstep between them, wrapping at n. */
function noise(r: () => number, n: number): (x: number) => number {
  const k = Array.from({ length: n }, () => r() * 2 - 1);
  return (x) => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    const a = k[((i % n) + n) % n], b = k[(((i + 1) % n) + n) % n];
    return a * (1 - u) + b * u;
  };
}

/** A walk around the outline: the point `d` px along it, with the outward normal. */
function outline(w: number, h: number, shape: Shape): { per: number; at: (d: number) => [x: number, y: number, nx: number, ny: number] } {
  if (shape === "round") {
    const rx = w / 2, ry = h / 2;
    const per = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry))); // Ramanujan
    return {
      per,
      at: (d) => {
        const t = (d / per) * Math.PI * 2 - Math.PI / 2;
        const c = Math.cos(t), s = Math.sin(t);
        const nx = c / Math.max(rx, 0.5), ny = s / Math.max(ry, 0.5), l = Math.hypot(nx, ny) || 1;
        return [rx + rx * c, ry + ry * s, nx / l, ny / l];
      },
    };
  }
  const per = 2 * (w + h);
  return {
    per,
    at: (d) => {
      if (d < w) return [d, 0, 0, -1];
      if (d < w + h) return [w, d - w, 1, 0];
      if (d < 2 * w + h) return [w - (d - w - h), h, 0, 1];
      return [0, h - (d - 2 * w - h), -1, 0];
    },
  };
}

/** A scissor cut: a few long, slightly crooked strokes per side, each a run of 6–14 px segments wobbling ±0.6 px. */
function cutPoints(w: number, h: number, r: () => number, shape: Shape): [number, number][] {
  const pts: [number, number][] = [];
  const wob = () => (r() * 2 - 1) * 0.6;
  const run = (ax: number, ay: number, bx: number, by: number) => {
    const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / 10));
    const ws = Array.from({ length: n }, () => 0.7 + r() * 0.6), sum = ws.reduce((s, v) => s + v, 0);
    const px = L ? -(by - ay) / L : 0, py = L ? (bx - ax) / L : 0;
    let t = 0;
    for (let i = 0; i < n - 1; i++) {
      t += ws[i] / sum;
      const o = wob();
      pts.push([ax + (bx - ax) * t + px * o, ay + (by - ay) * t + py * o]);
    }
    pts.push([bx, by]);
  };
  if (shape === "round") {
    // a hand-cut circle: a polygon whose radius drifts a little, never a perfect curve
    const { per, at } = outline(w, h, "round");
    const n = Math.max(8, Math.ceil(per / 10)), drift = noise(r, Math.max(3, Math.round(per / 60)));
    for (let i = 0; i < n; i++) {
      const d = ((i + (r() - 0.5) * 0.5) / n) * per, [x, y, nx, ny] = at(Math.max(0, d)), o = drift((i / n) * Math.max(3, Math.round(per / 60))) * 1.4 + wob();
      pts.push([x + nx * o, y + ny * o]);
    }
    return pts;
  }
  const c = () => (r() * 2 - 1) * 3; // corners a little off square
  const corners: [number, number][] = [[c(), c()], [w + c(), c()], [w + c(), h + c()], [c(), h + c()]];
  const start = corners[0];
  let prev = start;
  pts.push(start);
  for (let s = 0; s < 4; s++) {
    const end = corners[(s + 1) % 4];
    const strokes = 2 + Math.floor(r() * 3); // 2–4 strokes, joined at slight angles
    for (let k = 1; k <= strokes; k++) {
      const t = k / strokes;
      const jx = k < strokes ? (r() * 2 - 1) * 1.2 : 0, jy = k < strokes ? (r() * 2 - 1) * 1.2 : 0;
      const nxt: [number, number] = [corners[s][0] + (end[0] - corners[s][0]) * t + jx, corners[s][1] + (end[1] - corners[s][1]) * t + jy];
      run(prev[0], prev[1], nxt[0], nxt[1]);
      prev = nxt;
    }
  }
  pts.pop(); // the last point is the start again
  return pts;
}

/**
 * The outline of a w×h paper piece as SVG path data in CSS px, from `seed`: the same inputs always give the same
 * path. `torn`: a jagged two-octave tear, 5 px amplitude at every size, with `fringe`, the pale fibre core showing
 * 1–3 px outside it. `deckle`: the soft 1.6 px edge of hand-made paper. `cut`: scissor strokes. `shape: "round"`
 * follows an ellipse in the box instead of the rectangle.
 */
export function edgePaths(w: number, h: number, seed: number, edge: Edge, shape: Shape = "rect"): { d: string; fringe?: string } {
  w = Math.max(1, w);
  h = Math.max(1, h);
  const r = mulberry32((seed * 2654435761) ^ (edge === "torn" ? 0x51 : edge === "deckle" ? 0xd3 : 0xc7));
  if (edge === "cut") return { d: toPath(cutPoints(w, h, r, shape)) };
  const { per, at } = outline(w, h, shape);
  const amp = AMP[edge], n = Math.max(8, Math.ceil(per / STEP[edge]));
  const c1 = Math.max(3, Math.round(per / 40)), c2 = Math.max(5, Math.round(per / 9)), c3 = Math.max(3, Math.round(per / 14));
  const n1 = noise(r, c1), n2 = noise(r, c2), nf = noise(r, c3);
  const pts: [number, number][] = [], fr: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const u = i / n, [x, y, nx, ny] = at(u * per);
    const o = amp * (0.7 * n1(u * c1) + 0.3 * n2(u * c2)) + (r() - 0.5) * (edge === "torn" ? 1.2 : 0.8);
    pts.push([x + nx * o, y + ny * o]);
    if (edge === "torn") {
      const fw = Math.max(1, Math.min(3, 2 + 0.9 * nf(u * c3) + (r() - 0.5) * 0.8));
      fr.push([x + nx * (o + fw), y + ny * (o + fw)]);
    }
  }
  return edge === "torn" ? { d: toPath(pts), fringe: toPath(fr) } : { d: toPath(pts) };
}

/** `edgePaths(...).d`: the piece's outline as SVG path data, seeded and in CSS px from the measured size. */
export function edgePath(w: number, h: number, seed: number, edge: Edge, shape: Shape = "rect"): string {
  return edgePaths(w, h, seed, edge, shape).d;
}

// ---- the page's shared parts: stylesheet and fibre pattern --------------------------------------------------------

const SH = (a: number, b: number, c: number, d: number, e: number, f: number, k: string, al: number, bl: number) =>
  `drop-shadow(${a}px ${b}px ${c}px rgba(${k}, ${al})) drop-shadow(${d}px ${e}px ${f}px rgba(${k}, ${bl}))`;
const DEPTHS: [number, number, number, number, number, number, number, number][] = [
  [0.5, 1, 1, 1, 2, 2, 0.3, 0.2],
  [1, 1.5, 1.5, 2, 4, 4, 0.3, 0.23],
  [1.5, 2, 2, 3, 6, 6, 0.32, 0.26],
];
const CSS = `
[data-kit-cutout] { position: relative; isolation: isolate; box-sizing: border-box; border-radius: 0; }
[data-kit-cutout-paper] { position: absolute; left: 0; top: 0; overflow: visible; z-index: -1; pointer-events: none; }
[data-kit-cutout-body] { position: relative; box-sizing: border-box; min-height: 100%; height: 100%; padding: var(--kit-cut-pad, 16px 20px); border-radius: 0; overflow-wrap: anywhere; }
[data-kit-cutout-pins] { position: absolute; inset: 0; pointer-events: none; }
[data-kit-pin] { position: absolute; width: 0; height: 0; pointer-events: auto; z-index: 1; }
${DEPTHS.map(([a, b, c, d, e, f, al, bl], i) => `[data-kit-cutout][data-depth="${i + 1}"] > [data-kit-cutout-paper] { filter: ${SH(a, b, c, d, e, f, "40, 25, 10", al, bl)}; }
.dark [data-kit-cutout][data-depth="${i + 1}"] > [data-kit-cutout-paper] { filter: ${SH(a, b, c, d, e, f, "0, 0, 0", +(al * 1.5).toFixed(2), +(bl * 1.7).toFixed(2))}; }`).join("\n")}
`;

const TILE = 160;
let defs: { svg: SVGSVGElement; refs: number } | undefined;

/** A soft paper tile: fine speckle, low mottling and short fibres, light and dark, as alpha over the piece's colour. */
function fibreTile(): string {
  const c = document.createElement("canvas");
  c.width = c.height = TILE;
  const x = c.getContext("2d");
  if (!x) return "";
  const r = mulberry32(90210);
  const im = x.createImageData(TILE, TILE);
  const mottle = noise(r, 8), mottle2 = noise(r, 8);
  for (let y = 0; y < TILE; y++) {
    for (let X = 0; X < TILE; X++) {
      const m = 0.6 * mottle((X / TILE) * 8 + mottle2((y / TILE) * 8) * 2) + 0.4 * mottle2((y / TILE) * 8 + X / 40);
      const v = m * 0.5 + (r() - 0.5) * 0.9; // −1..1-ish
      const i = (y * TILE + X) * 4, L = v > 0 ? 255 : 60;
      im.data[i] = L; im.data[i + 1] = v > 0 ? 250 : 40; im.data[i + 2] = v > 0 ? 240 : 20;
      im.data[i + 3] = Math.min(255, Math.abs(v) * 34);
    }
  }
  x.putImageData(im, 0, 0);
  x.lineCap = "round";
  for (let k = 0; k < 220; k++) {
    const light = r() < 0.6, len = 4 + r() * 12, a = (r() - 0.5) * 1.2 + (r() < 0.3 ? Math.PI / 2 : 0);
    const sx = r() * TILE, sy = r() * TILE;
    x.strokeStyle = light ? `rgba(255,250,238,${0.07 + r() * 0.09})` : `rgba(60,40,20,${0.05 + r() * 0.07})`;
    x.lineWidth = 0.5 + r() * 0.7;
    for (const [ox, oy] of [[0, 0], [-TILE, 0], [0, -TILE], [-TILE, -TILE]]) { // wrap so the tile repeats seamlessly
      x.beginPath();
      x.moveTo(sx + ox, sy + oy);
      x.quadraticCurveTo(sx + ox + Math.cos(a) * len * 0.5 + (r() - 0.5) * 3, sy + oy + Math.sin(a) * len * 0.5 + (r() - 0.5) * 3, sx + ox + Math.cos(a) * len, sy + oy + Math.sin(a) * len);
      x.stroke();
    }
  }
  return c.toDataURL("image/png");
}

/** The stylesheet and one hidden <svg> holding the page's fibre <pattern>, made by the first Cutout, kept while any is mounted. */
function joinPaper(): () => void {
  if (!document.getElementById("kit-paper-css")) {
    const s = document.createElement("style");
    s.id = "kit-paper-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  if (!defs || !defs.svg.isConnected) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    const p = document.createElementNS(NS, "pattern");
    for (const [k, v] of Object.entries({ id: "kit-paper-fibre", patternUnits: "userSpaceOnUse", width: String(TILE), height: String(TILE) })) p.setAttribute(k, v);
    const img = document.createElementNS(NS, "image");
    for (const [k, v] of Object.entries({ href: fibreTile(), width: String(TILE), height: String(TILE) })) img.setAttribute(k, v);
    p.appendChild(img);
    const d = document.createElementNS(NS, "defs");
    d.appendChild(p);
    svg.appendChild(d);
    document.body.appendChild(svg);
    defs = { svg, refs: 0 };
  }
  const own = defs;
  own.refs++;
  let left = false;
  return () => {
    if (left) return;
    left = true;
    if (--own.refs <= 0) { own.svg.remove(); if (defs === own) defs = undefined; }
  };
}

// ---- Cutout -------------------------------------------------------------------------------------------------------

// Inside a PaperStack, the first Cutout down each branch is a layer (parallax, stacking); its own children are not.
const InStack = createContext<false | "still" | "moving">(false);

type CutoutProps = { children?: ReactNode; color: string; edge?: Edge; seed?: number; depth?: 0 | 1 | 2 | 3; shape?: Shape; jitter?: boolean; className?: string; style?: CSSProperties };

const PAD: Record<Edge, string> = { torn: "16px 20px", deckle: "12px 16px", cut: "12px 16px" };

function Piece({ children, color, edge = "torn", seed = 1, depth = 1, shape = "rect", className, style, transform }: CutoutProps & { transform?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const layer = useContext(InStack);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  useLayoutEffect(() => joinPaper(), []);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize((s) => {
      const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
      return s[0] === w && s[1] === h ? s : [w, h];
    });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [w, h] = size;
  const paths = useMemo(() => (w && h ? edgePaths(w, h, seed, edge, shape) : undefined), [w, h, seed, edge, shape]);
  const paper = useMemo(() => paths && (
    <svg data-kit-cutout-paper="" aria-hidden width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {paths.fringe && <path data-kit-cutout-fringe="" d={paths.fringe} style={{ fill: `color-mix(in srgb, ${color} 35%, #fffaf0)` }} />}
      <path data-kit-cutout-edge="" d={paths.d} style={{ fill: color }} />
      <path data-kit-cutout-fibre="" d={paths.d} fill="url(#kit-paper-fibre)" />
    </svg>
  ), [paths, w, h, color]);
  const all = Children.toArray(children);
  const pins = all.filter((c) => isValidElement(c) && c.type === Pin);
  const rest = all.filter((c) => !(isValidElement(c) && c.type === Pin));
  const d = Math.max(0, Math.min(3, Math.round(depth)));
  const stack: CSSProperties = layer ? { zIndex: d, translate: `calc(var(--kit-paper-x, 0px) * ${d}) calc(var(--kit-paper-y, 0px) * ${d})`, willChange: layer === "moving" && d ? "transform" : undefined } : {};
  return (
    <div ref={ref} data-kit-cutout="" data-edge={edge} data-depth={d} data-seed={seed} className={className}
      style={{ ["--kit-cut-pad" as string]: shape === "round" ? `${Math.round(0.15 * h + 6)}px ${Math.round(0.15 * w + 6)}px` : PAD[edge], ...stack, ...style, ...(transform ? { transform: [style?.transform, transform].filter(Boolean).join(" "), willChange: "transform" } : {}) }}>
      {paper}
      <InStack.Provider value={false}>
        <div data-kit-cutout-body="" style={paths ? { clipPath: `path('${paths.d}')` } : undefined}>{rest}</div>
        {pins.length > 0 && <div data-kit-cutout-pins="">{pins}</div>}
      </InStack.Provider>
    </div>
  );
}

function Jittered(p: CutoutProps) {
  const { jitter } = useStepped(12, { jitter: 0.5 });
  const [dx, dy, rot] = jitter(p.seed ?? 1);
  return <Piece {...p} transform={`translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${rot.toFixed(3)}deg)`} />;
}

/**
 * A piece of paper: a seeded `torn` (default), `cut` or `deckle` edge, shared fibre texture, and a short contact shadow
 * that grows with `depth` 0–3 (0 lies flat). Children stay real text, clipped by the edge, padded clear of it. Size it
 * like a div (`style={{ width, height }}` or by its content). `jitter`: re-placed by hand 12 times a second. `shape:
 * "round"` for suns, heads and wheels. `Pin` children are joints: their limbs may hang outside the piece.
 */
export function Cutout(p: CutoutProps): JSX.Element {
  return p.jitter ? <Jittered {...p} /> : <Piece {...p} />;
}

// ---- PaperStack ---------------------------------------------------------------------------------------------------

const PER_DEPTH = 8; // px of travel per depth level at most (24 px at depth 3)

/**
 * Layers its Cutouts by `depth` (higher in front) like the glass planes of a multiplane rig. `parallax="pointer"`
 * slides each layer opposite the pointer by depth × 6 px per 100 px (at most 8 px per level); `"scroll"` by page
 * scroll. Transforms only, on a gentle spring; still under reduced motion.
 */
export function PaperStack({ children, parallax = "none", className, style }: { children: ReactNode; parallax?: "pointer" | "scroll" | "none"; className?: string; style?: CSSProperties }): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() ?? false;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const write = (x: number, y: number) => { el.style.setProperty("--kit-paper-x", `${x.toFixed(2)}px`); el.style.setProperty("--kit-paper-y", `${y.toFixed(2)}px`); };
    write(0, 0);
    if (reduced || parallax === "none") return;
    const { stiffness: k, damping: c } = physical(SPRINGS.gentle);
    const pos = [0, 0], vel = [0, 0], goal = [0, 0];
    let raf = 0, last = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      let moving = false;
      for (const i of [0, 1]) {
        vel[i] += (-k * (pos[i] - goal[i]) - c * vel[i]) * dt;
        pos[i] += vel[i] * dt;
        if (Math.abs(pos[i] - goal[i]) < 0.01 && Math.abs(vel[i]) < 0.01) { pos[i] = goal[i]; vel[i] = 0; } else moving = true;
      }
      write(pos[0], pos[1]);
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const aim = (x: number, y: number) => {
      goal[0] = Math.max(-PER_DEPTH, Math.min(PER_DEPTH, x));
      goal[1] = Math.max(-PER_DEPTH, Math.min(PER_DEPTH, y));
      if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
    };
    const offs: (() => void)[] = [];
    if (parallax === "pointer") {
      const move = (e: PointerEvent) => {
        const b = el.getBoundingClientRect();
        aim(-(e.clientX - (b.left + b.width / 2)) * 0.06, -(e.clientY - (b.top + b.height / 2)) * 0.03);
      };
      const leave = () => aim(0, 0);
      addEventListener("pointermove", move, { passive: true });
      document.documentElement.addEventListener("pointerleave", leave);
      offs.push(() => removeEventListener("pointermove", move), () => document.documentElement.removeEventListener("pointerleave", leave));
    } else {
      // In a card the page scrolls outside the frame (aurora's scroll bridge); in a full page, the frame itself scrolls.
      const bridge = (window as unknown as { aurora?: { onScroll?(cb: (s: { raw: { progress: number } }) => void): () => void } }).aurora;
      const fromRect = () => { const b = el.getBoundingClientRect(); aim(0, -((b.top + b.height / 2) - innerHeight / 2) * 0.04); };
      addEventListener("scroll", fromRect, { passive: true });
      offs.push(() => removeEventListener("scroll", fromRect));
      const off = bridge?.onScroll?.((s) => aim(0, (0.5 - s.raw.progress) * 2 * PER_DEPTH));
      if (off) offs.push(off);
    }
    return () => { cancelAnimationFrame(raf); for (const f of offs) f(); write(0, 0); };
  }, [parallax, reduced]);
  return (
    <div ref={ref} data-kit-paper-stack="" data-parallax={reduced ? "none" : parallax} className={className} style={{ position: "relative", ...style }}>
      <InStack.Provider value={reduced || parallax === "none" ? "still" : "moving"}>{children}</InStack.Provider>
    </div>
  );
}

// ---- Pin ----------------------------------------------------------------------------------------------------------

/**
 * A brad (split pin) at `at` = [x, y] in the parent Cutout (`["50%", "20%"]`), and the limb pinned there: its children
 * rotate around the pin by `angle` degrees. Place the limb with its joint at the pin, e.g. `style={{ position:
 * "absolute", left: -12, top: -12 }}`. A new angle is reached in held 12 fps steps that land hard, like a hand moving
 * a puppet; at once under reduced motion. Keep swings within about ±25° per beat.
 */
export function Pin({ at, angle = 0, children }: { at: [x: string, y: string]; angle?: number; children: ReactNode }): JSX.Element {
  const reduced = useReducedMotion() ?? false;
  const [shown, setShown] = useState(angle);
  const cur = useRef(angle);
  useEffect(() => {
    if (reduced || cur.current === angle) { cur.current = angle; setShown(angle); return; }
    const stop = onStep(12, () => {
      const diff = angle - cur.current;
      cur.current = Math.abs(diff) < 1 ? angle : cur.current + diff * 0.5;
      setShown(cur.current);
      if (cur.current === angle) stop();
    });
    return stop;
  }, [angle, reduced]);
  return (
    <div data-kit-pin="" style={{ left: at[0], top: at[1] }}>
      <div data-kit-pin-rotor="" style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `rotate(${shown}deg)` }}>{children}</div>
      <svg data-kit-brad="" aria-hidden width={8} height={8} viewBox="0 0 8 8" style={{ position: "absolute", left: -4, top: -4, overflow: "visible", zIndex: 2, filter: "drop-shadow(0.5px 1px 0.6px rgba(30, 20, 8, 0.45))" }}>
        <circle cx={4} cy={4} r={3.6} fill="#5a4530" />
        <path d="M1.5 3.4 A2.7 2.7 0 0 1 4.6 1.4" fill="none" stroke="rgba(255, 238, 205, 0.75)" strokeWidth={1} strokeLinecap="round" />
        <path d="M2.4 4.7 L5.6 4.1" stroke="#2e2216" strokeWidth={0.7} strokeLinecap="round" />
      </svg>
    </div>
  );
}
