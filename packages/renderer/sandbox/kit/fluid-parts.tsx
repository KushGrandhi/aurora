import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, type AnimationPlaybackControls } from "motion/react";
import { SPRINGS, nearest, physical, project, relativeVelocity, rubberband } from "./fluid.ts";

/** Reduced-motion awareness plus the fluid spring presets: `spring("snappy")`, or `{ duration: 0 }` under reduced motion. */
export function useFluid(): { reduced: boolean; spring: (k?: keyof typeof SPRINGS) => object } {
  const reduced = useReducedMotion() ?? false;
  return { reduced, spring: (k = "default") => (reduced ? { duration: 0 } : SPRINGS[k]) };
}

/** Pointer velocity (px/s) over the last 100ms of samples; 0 when the pointer has been still. */
export function velocityTracker() {
  let samples: { at: number; p: number }[] = [];
  return {
    reset(p: number) { samples = [{ at: performance.now(), p }]; },
    add(p: number) {
      const at = performance.now();
      samples.push({ at, p });
      samples = samples.filter((s) => at - s.at <= 100);
    },
    velocity() {
      const now = performance.now();
      const recent = samples.filter((s) => now - s.at <= 100);
      if (recent.length < 2) return 0;
      const a = recent[0], b = recent[recent.length - 1];
      return (b.p - a.p) / (Math.max(1, b.at - a.at) / 1000);
    },
  };
}

const clamp = (v: number, b?: [number, number]) => (b ? Math.min(b[1], Math.max(b[0], v)) : v);

/**
 * Something the reader can throw. While dragging it follows the pointer, rubber-banding past `bounds`; on release it
 * coasts to where its momentum projects it (the nearest of `snaps`, if given), clamped to `bounds`, on a momentum
 * spring. Press it again mid-flight to catch it.
 */
export function Draggable({ axis = "x", snaps, bounds, onSettle, children }: { axis?: "x" | "y"; snaps?: number[]; bounds?: [number, number]; onSettle?: (v: number) => void; children: ReactNode }) {
  const value = useMotionValue(0);
  const { reduced } = useFluid();
  // Release velocity (px/s) carries into the spring; reduced motion jumps straight there.
  const settle = (velocity: number) => (reduced ? { duration: 0 } : { ...physical(SPRINGS.momentum), velocity });
  const held = useRef<{ from: number; start: number } | undefined>();
  const anim = useRef<AnimationPlaybackControls | undefined>();
  const track = useRef(velocityTracker());
  const pos = (e: { clientX: number; clientY: number }) => (axis === "x" ? e.clientX : e.clientY);
  const dim = bounds ? Math.max(1, bounds[1] - bounds[0]) : 1;
  const band = (raw: number) => {
    if (!bounds) return raw;
    if (raw < bounds[0]) return bounds[0] + rubberband(raw - bounds[0], dim);
    if (raw > bounds[1]) return bounds[1] + rubberband(raw - bounds[1], dim);
    return raw;
  };
  useEffect(() => () => anim.current?.stop(), []);
  return (
    <motion.div
      style={{ ...(axis === "x" ? { x: value } : { y: value }), touchAction: "none", cursor: "grab", width: "fit-content" }}
      onPointerDown={(e) => {
        anim.current?.stop();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        held.current = { from: pos(e), start: value.get() };
        track.current.reset(pos(e));
      }}
      onPointerMove={(e) => {
        if (!held.current) return;
        track.current.add(pos(e));
        value.set(band(held.current.start + pos(e) - held.current.from));
      }}
      onPointerUp={() => {
        if (!held.current) return;
        held.current = undefined;
        const v = track.current.velocity();
        const current = value.get();
        const projected = current + project(v);
        const target = clamp(snaps && snaps.length ? nearest(snaps, projected) : projected, bounds);
        anim.current = animate(value, target, { ...settle(relativeVelocity(v, current, target) * (target - current)), onComplete: () => onSettle?.(target) });
      }}
      onPointerCancel={() => {
        if (!held.current) return;
        held.current = undefined;
        const target = clamp(value.get(), bounds);
        anim.current = animate(value, target, { ...settle(0), onComplete: () => onSettle?.(target) });
      }}
    >
      {children}
    </motion.div>
  );
}

/** Gives immediate feedback on press: shrinks to `scale` the moment the pointer goes down, on a snappy spring. `block` fills the width instead of hugging its content. */
export function Press({ children, scale = 0.97, block = false }: { children: ReactNode; scale?: number; block?: boolean }) {
  const { spring } = useFluid();
  // tabIndex -1: motion makes a press target keyboard-focusable unless it has a tabindex, which would put a second,
  // invisible tab stop around the button or card inside
  return <motion.div tabIndex={-1} style={{ width: block ? undefined : "fit-content", outline: "none" }} whileTap={{ scale }} transition={spring("snappy")}>{children}</motion.div>;
}

/** Brings content in and out along the same path: fading, growing from 0.96 and sharpening from an 8px blur. */
export function Materialize({ show, children }: { show: boolean; children: ReactNode }) {
  const { reduced, spring } = useFluid();
  const hidden = reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, filter: "blur(8px)" };
  const shown = reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" };
  return (
    <AnimatePresence initial={false}>
      {show && <motion.div key="m" initial={hidden} animate={shown} exit={hidden} transition={spring("default")}>{children}</motion.div>}
    </AnimatePresence>
  );
}

// Thicker material for bigger surfaces: more blur, a denser tint (Apple's thin / regular / thick).
const MATERIAL = {
  thin: { blur: "blur(12px)", tint: 55 },
  regular: { blur: "blur(20px) saturate(180%)", tint: 65 },
  thick: { blur: "blur(30px) saturate(180%)", tint: 78 },
} as const;

/**
 * Shared CSS for the Fluid parts, added to the design's document once: the light-catching top edge, card shadows, the
 * keyboard focus ring and the type scale. In the `components` layer so a design's own Tailwind utilities still win.
 */
const FLUID_CSS = `@layer components {
:root { --kit-edge: rgba(255,255,255,.4); --kit-card-shadow: 0 1px 2px rgba(0,0,0,.06), 0 8px 24px rgba(0,0,0,.08); --kit-lift-shadow: 0 2px 4px rgba(0,0,0,.06), 0 16px 40px rgba(0,0,0,.14); --kit-track: color-mix(in srgb, var(--ink) 7%, transparent); --kit-thumb: var(--raised); --kit-switch-off: color-mix(in srgb, var(--ink) 16%, transparent); }
.dark { --kit-edge: rgba(255,255,255,.12); --kit-card-shadow: 0 1px 2px rgba(0,0,0,.4), 0 8px 24px rgba(0,0,0,.45); --kit-lift-shadow: 0 2px 4px rgba(0,0,0,.4), 0 16px 40px rgba(0,0,0,.6); --kit-track: color-mix(in srgb, var(--ink) 12%, transparent); --kit-thumb: color-mix(in srgb, var(--ink) 22%, var(--surface)); --kit-switch-off: color-mix(in srgb, var(--ink) 24%, transparent); }
.kit-focus:focus { outline: none; }
.kit-focus:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.kit-d { margin: 0; font-optical-sizing: auto; overflow-wrap: break-word; hyphens: auto; }
.kit-d-hero { font: 700 clamp(40px, 6vw + 16px, 80px)/1.05 var(--aurora-display); letter-spacing: -0.03em; color: var(--ink); text-wrap: balance; }
.kit-d-title { font: 600 clamp(28px, 2vw + 20px, 34px)/1.12 var(--aurora-display); letter-spacing: -0.02em; color: var(--ink); text-wrap: balance; }
.kit-d-headline { font: 600 22px/1.25 var(--aurora-display); letter-spacing: -0.01em; color: var(--ink); text-wrap: balance; }
.kit-d-body { font: 400 17px/1.5 var(--aurora-body); letter-spacing: 0; color: var(--ink-2); text-wrap: pretty; }
.kit-d-caption { font: 400 13px/1.35 var(--aurora-body); letter-spacing: 0.01em; color: var(--muted); }
@keyframes kit-mesh-drift { 0% { transform: translate3d(-4%, -3%, 0) rotate(0deg) scale(1.05); } 50% { transform: translate3d(3%, 2%, 0) rotate(4deg) scale(1.12); } 100% { transform: translate3d(-2%, 4%, 0) rotate(-3deg) scale(1.08); } }
@media (prefers-reduced-motion: reduce) { [data-kit-mesh] { animation: none !important; } }
}`;

/** Adds the Fluid parts' shared CSS to the document (once). */
export function useFluidCss() {
  if (typeof document !== "undefined" && !document.getElementById("kit-fluid-css")) {
    const el = document.createElement("style");
    el.id = "kit-fluid-css";
    el.textContent = FLUID_CSS;
    document.head.appendChild(el);
  }
}

function useReducedTransparency() {
  const q = "(prefers-reduced-transparency: reduce)";
  const [on, setOn] = useState(() => typeof matchMedia === "function" && matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const m = matchMedia(q);
    const f = () => setOn(m.matches);
    m.addEventListener?.("change", f);
    return () => m.removeEventListener?.("change", f);
  }, []);
  return on;
}

/**
 * A translucent material: content behind it blurs through a tint of the surface colour, with a 1px bright top edge
 * that catches the light (no grey border). Thicker levels for bigger surfaces. Solid when the reader asks for less
 * transparency.
 */
export function Pane({ level = "regular", className = "", style, children }: { level?: "thin" | "regular" | "thick"; className?: string; style?: CSSProperties; children: ReactNode }) {
  useFluidCss();
  const solid = useReducedTransparency();
  const m = MATERIAL[level];
  const base: CSSProperties = solid
    ? { background: "var(--raised)" }
    : { background: `color-mix(in srgb, var(--surface) ${m.tint}%, transparent)`, backdropFilter: m.blur, WebkitBackdropFilter: m.blur };
  return <div data-kit-pane={level} className={className} style={{ boxShadow: "inset 0 1px 0 var(--kit-edge, rgba(255,255,255,.4))", ...base, ...style }}>{children}</div>;
}
