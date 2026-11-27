import { useEffect, useLayoutEffect, useRef, useState, type JSX, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { grainActive, grainTile, mulberry32, onStep, redrawGrain, useGrainLayer, useStepped, type GrainLayer } from "./effects.tsx";
import { TitleCard, ensureFilmCss } from "./film-card.tsx";

// Silent film: a projected 4:3 gate that weaves and flickers, with dust, hairs and scratches, a vignette and a tint;
// intertitle cards; the iris. Everything the projector adds is drawn into the page's one grain canvas, on its 18 fps
// step, clipped to each gate. Under reduced motion the gate holds still: one frame with its vignette, tint and grain.

export { TitleCard };

type Tint = "silver" | "sepia" | "cyan" | "amber" | "rose";
const STEP_FPS = 18;
const SVGNS = "http://www.w3.org/2000/svg";

// ---- tints and tones: one static SVG filter each (monochrome first, then the colour) ------------------------------

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mixWhite = (h: string, k: number) => hex(h).map((v) => 1 - k + v * k); // a dyed base: multiply by the tint at k
// [shadow, highlight] per channel after desaturating; tints keep blacks deep, the sepia tone browns the shadows.
const GRADE: Record<Tint, [number[], number[]]> = {
  silver: [[0, 0, 0], hex("#F2F0EA")],
  sepia: [hex("#2B1D10"), hex("#F1E3C6")],
  cyan: [[0, 0, 0], mixWhite("#2F4E7A", 0.45)],
  amber: [[0, 0, 0], mixWhite("#D9A441", 0.45)],
  rose: [[0, 0, 0], mixWhite("#B5656B", 0.45)],
};
const rgb255 = (c: number[]) => c.map((v) => Math.round(v * 255)).join(",");

function ensureFilters() {
  if (typeof document === "undefined" || document.getElementById("kit-film-filters")) return;
  const svg = document.createElementNS(SVGNS, "svg");
  svg.id = "kit-film-filters";
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  const el = (tag: string, attrs: Record<string, string>, ...kids: Element[]) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    e.append(...kids);
    return e;
  };
  for (const [name, [lo, hi]] of Object.entries(GRADE)) {
    const contrast = ["R", "G", "B"].map((c) => el(`feFunc${c}`, { type: "linear", slope: "1.15", intercept: "-0.075" }));
    const colour = ["R", "G", "B"].map((c, i) => el(`feFunc${c}`, { type: "table", tableValues: `${lo[i].toFixed(3)} ${hi[i].toFixed(3)}` }));
    svg.append(el("filter", { id: `kit-film-${name}`, "color-interpolation-filters": "sRGB", x: "0", y: "0", width: "100%", height: "100%" },
      el("feColorMatrix", { type: "saturate", values: "0" }), el("feComponentTransfer", {}, ...contrast), el("feComponentTransfer", {}, ...colour)));
  }
  document.body.appendChild(svg);
}

// ---- the projector, frame by frame (all seeded: the same frame number always draws the same) ----------------------

/** Gate weave for a frame: mostly vertical (±w px y, ±0.3w x), with a 3–4 px jump about every 4–8 s. */
export function weaveAt(frame: number, w: number): [number, number] {
  if (!w) return [0, 0];
  const r = mulberry32(Math.imul(frame, 2654435761) ^ 0x51ed27);
  let dy = (r() * 2 - 1) * w;
  const dx = (r() * 2 - 1) * 0.3 * w;
  const jump = mulberry32(Math.floor(frame / 2) * 7919 + 11)(); // a jump holds 2 frames
  if (jump < 1 / 54) dy += (jump < 1 / 108 ? -1 : 1) * (2.5 + w);
  return [dx, dy];
}

/** Exposure for a frame: 0.94–1.04, with a rare one-frame dip to 0.88; scaled toward 1 by `amount` (0–1). */
export function exposureAt(frame: number, seed: number, amount: number): number {
  const r = mulberry32(Math.imul(frame, 0x9e3779b1) ^ seed);
  let b = 0.94 + r() * 0.1;
  if (r() < 1 / 36) b = 0.88;
  return 1 + (b - 1) * amount;
}

const tilePatterns = new WeakMap<CanvasRenderingContext2D, CanvasPattern[]>();
function monoGrain(ctx: CanvasRenderingContext2D): CanvasPattern[] {
  let p = tilePatterns.get(ctx);
  if (!p) tilePatterns.set(ctx, (p = [0, 1, 2, 3].map((i) => ctx.createPattern(grainTile(4242 + i * 131, "mono"), "repeat")!)));
  return p;
}

type FilmDraw = { x: number; y: number; w: number; h: number; s: number; frame: number; seed: number; flicker: number; light: number[]; reduced: boolean; fade: number; pageGrain: boolean };

/** Draws one gate's projector layer: grain, vignette, flicker, then dust, a hair and a scratch. Returns the exposure. */
function drawGate(ctx: CanvasRenderingContext2D, o: FilmDraw): number {
  const { x, y, w, h, s, frame: f, seed } = o;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, [Math.min(w * 0.03, h * 0.04)]);
  ctx.clip();
  // grain, inside the gate only (mono, 0.07: film grain, never TV snow); a page <Grain> already covers the gate, and
  // both together (up to 0.15) would read as video static
  if (!o.pageGrain) {
    const pats = monoGrain(ctx);
    ctx.globalAlpha = 0.07;
    ctx.setTransform(1, 0, 0, 1, x + ((f * 97) % 256), y + ((f * 61) % 256));
    ctx.fillStyle = pats[(f + seed) % 4];
    ctx.fillRect(-256 - x, -256 - y, ctx.canvas.width + 512, ctx.canvas.height + 512);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  }
  // vignette: the edges fall off about 30% darker, the corners to 60%
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(w / 2, h / 2);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.SQRT2);
  g.addColorStop(0.39, "rgba(0,0,0,0)");
  g.addColorStop(0.55, "rgba(0,0,0,0.07)");
  g.addColorStop(0.71, "rgba(0,0,0,0.3)");
  g.addColorStop(1, "rgba(0,0,0,0.6)");
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  if (o.reduced) return 1;
  // exposure flicker, and the fade up from black when a reel starts
  const e = exposureAt(f, seed, o.flicker);
  const black = Math.max(1 - e, 0) + (1 - Math.max(1 - e, 0)) * o.fade;
  if (black > 0) { ctx.fillStyle = `rgba(0,0,0,${black.toFixed(3)})`; ctx.fillRect(x, y, w, h); }
  else if (e > 1) { ctx.fillStyle = `rgba(${rgb255(o.light)},${(e - 1).toFixed(3)})`; ctx.fillRect(x, y, w, h); }
  const light = (a: number) => `rgba(${rgb255(o.light)},${a.toFixed(2)})`;
  const dark = (a: number) => `rgba(12,10,8,${a.toFixed(2)})`;
  // dust: 0–3 single-frame specks, 1–4 px, mostly white (negative damage), some dark (print damage)
  const r = mulberry32(Math.imul(f, 9301) ^ seed);
  const n = [0, 0, 1, 1, 1, 2, 2, 3][Math.floor(r() * 8)];
  for (let i = 0; i < n; i++) {
    const px = x + r() * w, py = y + r() * h, size = (0.5 + r() * 1.5) * s;
    ctx.fillStyle = r() < 0.65 ? light(0.55 + r() * 0.35) : dark(0.5 + r() * 0.3);
    ctx.beginPath();
    ctx.ellipse(px, py, size * (0.6 + r() * 0.8), size * (0.6 + r() * 0.8), r() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // a hair caught in the gate: lingers 2–6 frames, curling a little as it shifts
  const epoch = Math.floor(f / 8), rh = mulberry32(epoch * 7349 + seed);
  if (rh() < 0.3 && f % 8 < 2 + Math.floor(rh() * 5)) {
    const hx = x + (0.1 + rh() * 0.8) * w, hy = y + (0.1 + rh() * 0.8) * h, len = (20 + rh() * 50) * s, a = rh() * Math.PI * 2, drift = (f % 8) * 0.4 * s;
    ctx.strokeStyle = dark(0.55);
    ctx.lineWidth = 0.8 * s;
    ctx.beginPath();
    ctx.moveTo(hx + drift, hy);
    ctx.bezierCurveTo(hx + Math.cos(a) * len * 0.5 + drift, hy + Math.sin(a) * len * 0.2, hx + Math.cos(a + 1.2) * len * 0.6, hy + Math.sin(a + 1.2) * len * 0.7, hx + Math.cos(a + 0.6) * len, hy + Math.sin(a + 0.6) * len);
    ctx.stroke();
  }
  // a scratch: present about 30% of the time, 1 px, wandering ±20 px over 2 s, never ruler-straight
  const seg = Math.floor(f / 54), rs = mulberry32(seg * 5113 + seed);
  if (rs() < 0.3) {
    const x0 = x + (0.15 + rs() * 0.7) * w, phase = rs() * 6.28, alpha = 0.2 + rs() * 0.15, gap = rs();
    const sx = x0 + 20 * s * Math.sin((f / 72) * Math.PI * 2 + phase) + (r() - 0.5) * 1.2 * s;
    ctx.strokeStyle = light(alpha);
    ctx.lineWidth = s;
    ctx.beginPath();
    for (let yy = 0, k = 0; yy <= h; yy += 30 * s, k++) {
      const px = sx + Math.sin(k * 1.7 + phase) * 0.6 * s;
      if (Math.abs(yy / h - gap) < 0.06) ctx.moveTo(px, y + yy); else if (k) ctx.lineTo(px, y + yy); else ctx.moveTo(px, y + yy);
    }
    ctx.stroke();
  }
  return e;
}

let filmSeq = 0;
const clamp = (v: number, lo: number, hi: number, d: number) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);

/**
 * A projected picture: its children in a 4:3 gate (soft corners, black surround) that weaves in held steps, flickers
 * in exposure, collects dust, hairs and scratches, darkens at the edges and is graded in `tint`. `weave` is the
 * vertical drift in px (default 1, at most 3); `flicker` 0–1 scales the exposure change (default 1: 0.94–1.04 with a
 * rare dip to 0.88). `aspect="full"` drops the 4:3 box. Still under reduced motion (vignette, tint and grain remain).
 */
export function Film({ children, fps = STEP_FPS, weave = 1, flicker = 1, tint = "silver", aspect = "4:3" }: { children: ReactNode; fps?: number; weave?: number; flicker?: number; tint?: Tint; aspect?: "4:3" | "full" }): JSX.Element {
  ensureFilmCss();
  const reduced = useReducedMotion() ?? false;
  const { frame } = useStepped(clamp(fps, 8, 24, STEP_FPS));
  const w = clamp(weave, 0, 3, 1), fl = clamp(flicker, 0, 1, 1);
  const t: Tint = tint in GRADE ? tint : "silver";
  const [dx, dy] = reduced ? [0, 0] : weaveAt(frame, w);
  const root = useRef<HTMLDivElement>(null), gate = useRef<HTMLDivElement>(null);
  const shown = useRef<[number, number]>([0, 0]);
  shown.current = [dx, dy];
  const [seed] = useState(() => (++filmSeq * 0x2c1b3c6d) >>> 0);
  const born = useRef(-1);

  const layer: GrainLayer = (ctx, f, size) => {
    const el = gate.current, c = ctx.canvas;
    if (!el || !root.current) return;
    const b = el.getBoundingClientRect();
    // where the gate is this step: on the shared 18 fps clock the weave for `f` is the one React commits now
    const [ox, oy] = shown.current, [nx, ny] = size.reduced ? [0, 0] : fps === STEP_FPS ? weaveAt(f, w) : [ox, oy];
    const s = c.width / (c.clientWidth || c.width);
    const x = (b.left - ox + nx) * s, y = (b.top - oy + ny - size.top) * s, gw = b.width * s, gh = b.height * s;
    if (gw <= 0 || y > size.height || y + gh < 0) return;
    if (!size.reduced && born.current < 0) born.current = f;
    const k = f - born.current, fade = size.reduced || k >= 8 ? 0 : 1 - k / 8;
    const pageGrain = grainActive();
    const e = drawGate(ctx, { x, y, w: gw, h: gh, s, frame: f, seed, flicker: fl, light: GRADE[t][1], reduced: size.reduced, fade, pageGrain });
    root.current.dataset.kitFilmExposure = e.toFixed(3);
    root.current.dataset.kitFilmGrain = pageGrain ? "page" : "own";
  };
  useGrainLayer(layer);

  // the canvas is fixed to the screen: redraw the gate's layer when the page scrolls or the layout moves under it
  useEffect(() => {
    ensureFilters();
    let raf = 0;
    const again = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; redrawGrain(); }); };
    addEventListener("scroll", again, { capture: true, passive: true });
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(again) : undefined;
    if (root.current) ro?.observe(root.current);
    ro?.observe(document.body);
    return () => { removeEventListener("scroll", again, { capture: true }); ro?.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  return (
    <div ref={root} data-kit-film={t} className="kit-film">
      <div data-kit-film-weave="" className="kit-film-weave" style={{ transform: dx || dy ? `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)` : undefined }}>
        <div ref={gate} data-kit-film-gate="" data-aspect={aspect === "full" ? "full" : "4:3"} className="kit-film-gate" style={{ filter: `url(#kit-film-${t})` }}>
          {children}
        </div>
      </div>
    </div>
  );
}

// ---- the iris -----------------------------------------------------------------------------------------------------

const IRIS_STEPS = 18; // 1 s at 18 fps
const ease = (p: number) => p * p * (3 - 2 * p);
const at1 = (v: string, size: number) => (v.trim().endsWith("%") ? (parseFloat(v) / 100) * size : parseFloat(v) || 0);

/**
 * Opens or closes its children through a soft-edged circle to and from black, centred `at` (default the middle), in
 * held 18 fps steps over a second. Closing and opening travel the same path; reversing midway turns back along it.
 * From the moment it starts to close the content is inert and hidden from assistive tech; once open it is unclipped. `onSettle(open)` runs
 * when it arrives. Instant under reduced motion.
 */
export function Iris({ open, children, at = ["50%", "50%"], onSettle }: { open: boolean; children: ReactNode; at?: [string, string]; onSettle?: (open: boolean) => void }): JSX.Element {
  ensureFilmCss();
  const reduced = useReducedMotion() ?? false;
  const target = open ? 1 : 0;
  const [step, setStep] = useState(target * IRIS_STEPS);
  const clip = useRef<HTMLDivElement>(null);
  const [far, setFar] = useState(0);
  const settled = useRef(step);
  const now = useRef(step);
  now.current = step;
  const cb = useRef(onSettle);
  cb.current = onSettle;

  useLayoutEffect(() => {
    const el = clip.current;
    if (!el) return;
    const measure = () => {
      const w = el.offsetWidth, h = el.offsetHeight, cx = at1(at[0], w), cy = at1(at[1], h);
      setFar(Math.ceil(Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy))));
    };
    measure();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : undefined;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [at[0], at[1]]);

  useEffect(() => {
    const goal = target * IRIS_STEPS;
    if (reduced) { setStep(goal); return; }
    if (now.current === goal) return;
    const stop = onStep(STEP_FPS, (f) => {
      const q = now.current;
      if (q === goal) { stop(); return; }
      setStep(q < goal ? q + 1 : q - 1); // one step per tick, like a hand on the crank: every pass draws the same circles
    });
    return stop;
  }, [target, reduced]);

  const shut = step === 0, closing = target === 0; // out of reach the moment it starts to close, not once it is shut
  useEffect(() => {
    clip.current?.toggleAttribute("inert", closing);
    if (step === target * IRIS_STEPS && settled.current !== step) { settled.current = step; cb.current?.(step > 0); }
  }, [step, target, closing]);

  const r = +(far * ease(step / IRIS_STEPS)).toFixed(1), moving = step > 0 && step < IRIS_STEPS;
  const centre = `${at[0]} ${at[1]}`;
  return (
    <div data-kit-iris={shut ? "shut" : step === IRIS_STEPS ? "open" : "moving"} className="kit-iris">
      <div ref={clip} data-kit-iris-clip="" aria-hidden={closing || undefined} className="kit-iris-clip" style={{ clipPath: step === IRIS_STEPS ? undefined : `circle(${shut ? 0 : r}px at ${centre})` }}>
        {children}
        {moving && <div aria-hidden="true" className="kit-iris-edge" style={{ background: `radial-gradient(circle at ${centre}, transparent ${(r * 0.96).toFixed(1)}px, #0A0908 ${r}px)` }} />}
      </div>
    </div>
  );
}
