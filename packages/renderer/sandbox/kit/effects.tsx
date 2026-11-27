import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";

// Shared effects for the style elements: stepped time with hand jitter, hand-drawn line boil and film grain.
// All of them step on one module-level clock per fps, so everything on the page moves on the same beat.

/** Seeded PRNG (mulberry32): never Math.random, so tiles and jitter are the same on every load. */
export function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- the stepped clock --------------------------------------------------------------------------------------------

type Ticker = { subs: Set<(frame: number) => void>; raf: number; last: number };
const tickers = new Map<number, Ticker>();
const T0 = typeof performance !== "undefined" ? performance.now() : 0;

/** Calls `cb(frame)` each time the shared `fps` clock ticks over. Returns the unsubscribe. */
export function onStep(fps: number, cb: (frame: number) => void): () => void {
  let tk = tickers.get(fps);
  if (!tk) {
    const t: Ticker = { subs: new Set(), raf: 0, last: -1 };
    const loop = (now: number) => {
      const f = Math.floor(((now - T0) * fps) / 1000);
      if (f !== t.last) {
        t.last = f;
        for (const s of t.subs) s(f);
      }
      t.raf = requestAnimationFrame(loop);
    };
    t.raf = requestAnimationFrame(loop);
    tickers.set(fps, (tk = t));
  }
  tk.subs.add(cb);
  const own = tk;
  return () => {
    own.subs.delete(cb);
    if (!own.subs.size && tickers.get(fps) === own) {
      cancelAnimationFrame(own.raf);
      tickers.delete(fps);
    }
  };
}

const ZERO: [number, number, number] = [0, 0, 0];

/** A stable offset for (frame, seed): dx, dy within ±j px and a rotation within ±0.8j degrees. */
export function jitterAt(frame: number, seed: number, j: number): [number, number, number] {
  if (!j) return ZERO;
  const r = mulberry32((frame * 7919) ^ (seed * 104729 + 0x9e3779b9));
  return [(r() * 2 - 1) * j, (r() * 2 - 1) * j, (r() * 2 - 1) * j * 0.8];
}

/**
 * Time that ticks at `fps` (default 12, "on twos") instead of gliding: `frame` counts ticks, `t` is seconds at the last
 * tick. `jitter(seed)` gives a hand-placed offset `[dx px, dy px, rot deg]` that is stable for the frame and changes
 * on the next one (`opts.jitter` px, default 0.5). Under reduced motion the clock is paused and jitter is zero.
 */
export function useStepped(fps = 12, opts?: { jitter?: number }): { frame: number; t: number; jitter: (seed: number) => [dx: number, dy: number, rot: number] } {
  const reduced = useReducedMotion() ?? false;
  const [frame, setFrame] = useState(0);
  useEffect(() => (reduced ? undefined : onStep(fps, setFrame)), [fps, reduced]);
  const j = reduced ? 0 : (opts?.jitter ?? 0.5);
  return { frame, t: frame / fps, jitter: (seed: number) => jitterAt(frame, seed, j) };
}

// ---- line boil ----------------------------------------------------------------------------------------------------

// One hidden <svg> holds the page's boil filters, one per (amount, fps), shared by every Boil that uses it.
type BoilFilter = { el: SVGFilterElement; turb: SVGFETurbulenceElement; refs: number; stop?: () => void };
const boils = new Map<string, BoilFilter>();
let boilSvg: SVGSVGElement | undefined;
const SVG = "http://www.w3.org/2000/svg";

function boilFilter(id: string, amount: number): BoilFilter {
  let b = boils.get(id);
  if (b) { b.refs++; return b; }
  if (!boilSvg || !boilSvg.isConnected) {
    boilSvg = document.createElementNS(SVG, "svg");
    boilSvg.setAttribute("aria-hidden", "true");
    boilSvg.setAttribute("width", "0");
    boilSvg.setAttribute("height", "0");
    boilSvg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    document.body.appendChild(boilSvg);
  }
  const el = document.createElementNS(SVG, "filter");
  el.id = id;
  for (const [k, v] of Object.entries({ x: "-5%", y: "-5%", width: "110%", height: "110%", "color-interpolation-filters": "sRGB" })) el.setAttribute(k, v);
  const turb = document.createElementNS(SVG, "feTurbulence");
  for (const [k, v] of Object.entries({ type: "fractalNoise", baseFrequency: "0.035", numOctaves: "2", seed: "1", result: "n" })) turb.setAttribute(k, v);
  const disp = document.createElementNS(SVG, "feDisplacementMap");
  for (const [k, v] of Object.entries({ in: "SourceGraphic", in2: "n", scale: String(amount * 2), xChannelSelector: "R", yChannelSelector: "G" })) disp.setAttribute(k, v);
  el.append(turb, disp);
  boilSvg.appendChild(el);
  b = { el, turb, refs: 1 };
  boils.set(id, b);
  return b;
}

function releaseBoil(id: string) {
  const b = boils.get(id);
  if (!b || --b.refs > 0) return;
  b.stop?.();
  b.el.remove();
  boils.delete(id);
  if (!boils.size) { boilSvg?.remove(); boilSvg = undefined; }
}

/**
 * Hand-drawn line boil: the children's lines wobble as if redrawn every frame, cycling three drawings at `fps`
 * (default 12). `amount` is the wobble in px (default 1.5). It re-rasterises the wrapped area on every frame, so wrap
 * small things only (an illustration, an icon, a heading), never a whole page or section. Held still (no boil, lines
 * stay hand-drawn) under reduced motion.
 */
export function Boil({ children, amount = 1.5, fps = 12 }: { children: ReactNode; amount?: number; fps?: number }) {
  const reduced = useReducedMotion() ?? false;
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = `kit-boil-${String(amount).replace(/\W/g, "_")}-${fps}-${reduced ? "r" : "m"}`;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const b = boilFilter(id, amount);
    if (!reduced && !b.stop) b.stop = onStep(fps, (f) => b.turb.setAttribute("seed", String(1 + (f % 3))));
    setReady(true);
    return () => releaseBoil(id);
  }, [id, amount, fps, reduced]);
  return (
    <div data-kit-boil={uid} style={{ display: "inline-block", maxWidth: "100%", verticalAlign: "top", filter: ready ? `url(#${id})` : undefined }}>
      {children}
    </div>
  );
}

// ---- film grain ---------------------------------------------------------------------------------------------------

type Tone = "warm" | "cool" | "mono";
const TINT: Record<Tone, [number, number, number]> = { warm: [1, 0.97, 0.9], cool: [0.9, 0.97, 1], mono: [1, 1, 1] };
const TILE = 256;
const GRAIN_FPS = 18;
const MAX_OPACITY = 0.08;
const MAX_PIXELS = 4_000_000; // a very tall frame gets a coarser backing store rather than an unbounded one

/** One film-grain tile: fine gaussian noise plus a half-resolution clump layer, centred on mid-grey, tinted. */
export function grainTile(seed: number, tone: Tone): HTMLCanvasElement {
  const r = mulberry32(seed);
  const g = () => (r() + r() + r() + r() - 2) / 0.577; // ~N(0, 1)
  const c = document.createElement("canvas");
  c.width = c.height = TILE;
  const x = c.getContext("2d")!;
  const im = x.createImageData(TILE, TILE);
  const H = TILE / 2;
  const clump = new Float32Array(H * H);
  for (let i = 0; i < clump.length; i++) clump[i] = g();
  const [tr, tg, tb] = TINT[tone];
  for (let y = 0; y < TILE; y++) {
    for (let X = 0; X < TILE; X++) {
      const v = 0.6 * g() + 0.8 * clump[(y >> 1) * H + (X >> 1)];
      const L = Math.max(0, Math.min(255, 128 + v * 48));
      const i = (y * TILE + X) * 4;
      im.data[i] = L * tr; im.data[i + 1] = L * tg; im.data[i + 2] = L * tb; im.data[i + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
  return c;
}

/** `top`: where the canvas starts, in px from the top of the design's viewport (the canvas covers only the visible part). */
export type GrainLayer = (ctx: CanvasRenderingContext2D, frame: number, size: { width: number; height: number; top: number; reduced: boolean }) => void;
type GrainOpts = { opacity: number; tone: Tone };

// The page's one grain canvas: created by the first Grain (or grain layer), removed when the last one leaves.
const grain = {
  canvas: undefined as HTMLCanvasElement | undefined,
  ctx: undefined as CanvasRenderingContext2D | undefined,
  users: new Map<symbol, GrainOpts | null>(), // null: a layer user that does not set grain options
  layers: new Map<symbol, GrainLayer>(),
  patterns: new Map<Tone, CanvasPattern[]>(),
  frame: 0,
  reduced: false,
  stop: undefined as (() => void) | undefined,
  cleanup: [] as (() => void)[],
  // The part of the design's viewport the reader can see, in its client px; null until first measured.
  view: null as { top: number; bottom: number } | null,
  tallest: 0, // the tallest visible span seen: about the reader's screen height
  top: 0,
};

// A design card grows with its content (up to 2400 px), so a fixed canvas would span the whole card. Instead the
// canvas is about a screen tall and follows the part of the card on screen. Bands pinned over the design's viewport,
// watched by an IntersectionObserver (which measures against the reader's real screen, even inside a frame), say
// which part that is.
const BAND = 100;
const OVERSCAN = 64;

function watchView(): () => void {
  if (typeof IntersectionObserver !== "function") return () => {};
  const box = document.createElement("div");
  box.setAttribute("aria-hidden", "true");
  box.style.cssText = "position:fixed;inset:0;pointer-events:none;opacity:0;z-index:-1;overflow:hidden";
  document.body.appendChild(box);
  const rects = new Map<Element, { top: number; bottom: number } | null>();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) rects.set(e.target, e.isIntersecting && e.intersectionRect.height > 0 ? { top: e.intersectionRect.top, bottom: e.intersectionRect.bottom } : null);
    let top = Infinity, bottom = -Infinity;
    for (const r of rects.values()) if (r) { top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); }
    const was = grainVisible();
    grain.view = bottom > top ? { top, bottom } : { top: 0, bottom: 0 };
    placeGrain();
    if (!was && grainVisible()) drawGrain(); // back on screen: don't wait for the next step (or forever, if still)
  }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
  const bands = () => {
    io.disconnect();
    rects.clear();
    box.replaceChildren();
    for (let y = 0; y < innerHeight; y += BAND) {
      const b = document.createElement("div");
      b.style.cssText = `position:absolute;left:0;width:1px;top:${y}px;height:${Math.min(BAND, innerHeight - y)}px`;
      box.appendChild(b);
      io.observe(b);
    }
  };
  bands();
  let h = innerHeight;
  const onResize = () => { if (innerHeight !== h) { h = innerHeight; bands(); } };
  addEventListener("resize", onResize);
  return () => { io.disconnect(); box.remove(); removeEventListener("resize", onResize); };
}

/** Size the canvas to about a screen and move it over the visible part (a transform: no layout, no redraw). */
function placeGrain() {
  const c = grain.canvas;
  if (!c) return;
  const v = grain.view;
  const vh = innerHeight;
  if (v) grain.tallest = Math.max(grain.tallest, v.bottom - v.top);
  const H = Math.min(vh, v ? grain.tallest + 2 * OVERSCAN : Math.min(vh, 1200));
  const top = v ? Math.max(0, Math.min(vh - H, v.top - OVERSCAN)) : 0;
  if (c.style.height !== `${H}px`) { c.style.height = `${H}px`; sizeGrain(); }
  if (top !== grain.top) { grain.top = top; c.style.transform = `translateY(${top}px)`; if (grain.layers.size) drawGrain(); } // layers sit on the page: keep them there
}

const grainVisible = () => !grain.view || grain.view.bottom > grain.view.top;

/** Redraws the grain canvas now, same frame (a layer whose content moved on the page, as on a scroll). */
export const redrawGrain = () => drawGrain();
/** Whether a page `<Grain>` is drawing (mounted with opacity above 0): Film then leaves the grain to it. */
export const grainActive = () => (grainOpts()?.opacity ?? 0) > 0;

function grainOpts(): GrainOpts | null {
  let o: GrainOpts | null = null;
  for (const v of grain.users.values()) if (v) o = v; // the most recently mounted Grain wins
  return o;
}

function patterns(tone: Tone): CanvasPattern[] {
  let p = grain.patterns.get(tone);
  if (!p) {
    p = [0, 1, 2, 3].map((i) => grain.ctx!.createPattern(grainTile(1234 + i * 77 + tone.length * 1009, tone), "repeat")!);
    grain.patterns.set(tone, p);
  }
  return p;
}

function drawGrain() {
  const { canvas, ctx, frame } = grain;
  if (!canvas || !ctx || !grainVisible()) return;
  const o = grainOpts();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (o && o.opacity > 0) {
    const pats = patterns(o.tone);
    ctx.globalAlpha = o.opacity;
    ctx.setTransform(1, 0, 0, 1, (frame * 97) % TILE, (frame * 61) % TILE);
    ctx.fillStyle = pats[frame % pats.length];
    ctx.fillRect(-TILE, -TILE, canvas.width + TILE, canvas.height + TILE);
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  for (const layer of grain.layers.values()) {
    ctx.save();
    layer(ctx, frame, { width: canvas.width, height: canvas.height, top: grain.top, reduced: grain.reduced });
    ctx.restore();
  }
}

function sizeGrain() {
  const c = grain.canvas;
  if (!c) return;
  const w = Math.max(1, Math.round(c.clientWidth || innerWidth)), h = Math.max(1, Math.round(c.clientHeight || 1));
  const s = w * h > MAX_PIXELS ? Math.sqrt(MAX_PIXELS / (w * h)) : 1;
  const W = Math.round(w * s), H = Math.round(h * s);
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; drawGrain(); }
}

function runGrain() {
  grain.stop?.();
  grain.stop = undefined;
  if (grain.reduced) { drawGrain(); return; } // one still frame
  grain.stop = onStep(GRAIN_FPS, (f) => { grain.frame = f; drawGrain(); });
}

function syncGrainAttrs() {
  const c = grain.canvas, o = grainOpts();
  if (!c) return;
  c.dataset.opacity = String(o?.opacity ?? 0);
  c.dataset.tone = o?.tone ?? "";
}

function joinGrain(key: symbol, opts: GrainOpts | null, layer?: GrainLayer) {
  grain.users.set(key, opts);
  if (layer) grain.layers.set(key, layer);
  if (!grain.canvas) {
    const c = document.createElement("canvas");
    c.setAttribute("data-kit-grain", "");
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:fixed;top:0;left:0;width:100%;pointer-events:none;z-index:2147483000;display:block;will-change:transform";
    document.body.appendChild(c);
    grain.canvas = c;
    grain.ctx = c.getContext("2d")!;
    grain.patterns.clear();
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    grain.reduced = mq.matches;
    const onMq = () => { grain.reduced = mq.matches; runGrain(); };
    mq.addEventListener?.("change", onMq);
    const onResize = () => { grain.tallest = 0; placeGrain(); sizeGrain(); };
    addEventListener("resize", onResize);
    grain.view = null;
    grain.tallest = 0;
    grain.top = 0;
    grain.cleanup = [() => mq.removeEventListener?.("change", onMq), () => removeEventListener("resize", onResize), watchView()];
    placeGrain();
    sizeGrain();
    runGrain();
  }
  syncGrainAttrs();
  drawGrain();
}

function leaveGrain(key: symbol) {
  grain.users.delete(key);
  grain.layers.delete(key);
  if (grain.users.size) { syncGrainAttrs(); drawGrain(); return; }
  grain.stop?.();
  grain.stop = undefined;
  for (const f of grain.cleanup) f();
  grain.cleanup = [];
  grain.canvas?.remove();
  grain.canvas = grain.ctx = undefined;
  grain.patterns.clear();
}

/**
 * Film grain over the whole page: one fixed canvas of soft, clumped film grain, re-drawn at 18 fps. However many
 * `<Grain>`s a page has, there is one canvas; the last one mounted sets the options. `opacity` defaults to 0.05 and is
 * capped at 0.08 (stronger reads as video static). `tone`: `warm` (default), `cool`, `mono`. A single still frame under
 * reduced motion.
 */
export function Grain({ opacity = 0.05, tone = "warm" }: { opacity?: number; tone?: Tone }): null {
  const [key] = useState(() => Symbol("grain"));
  const op = Math.max(0, Math.min(MAX_OPACITY, Number.isFinite(opacity) ? opacity : 0.05));
  const t: Tone = tone in TINT ? tone : "warm";
  useEffect(() => {
    joinGrain(key, { opacity: op, tone: t });
    return () => leaveGrain(key);
  }, [key, op, t]);
  return null;
}

/**
 * For elements that draw into the page's grain canvas (Film's dust and scratches): `draw(ctx, frame, size)` runs after
 * the grain on every 18 fps step (once under reduced motion; check `size.reduced`). The canvas is at CSS-pixel
 * resolution with opacity 1, so draw with your own alpha. Mounting a layer alone creates the canvas without grain.
 */
export function useGrainLayer(draw: GrainLayer): void {
  const [key] = useState(() => Symbol("grain-layer"));
  const latest = useRef(draw);
  latest.current = draw; // a new function each render is fine: the layer always calls the latest one
  useEffect(() => {
    joinGrain(key, null, (ctx, frame, size) => latest.current(ctx, frame, size));
    return () => leaveGrain(key);
  }, [key]);
}
