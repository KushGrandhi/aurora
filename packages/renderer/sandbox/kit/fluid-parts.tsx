import { useEffect, useRef, useState, type ReactNode } from "react";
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

/** Gives immediate feedback on press: shrinks to `scale` the moment the pointer goes down, on a snappy spring. */
export function Press({ children, scale = 0.97 }: { children: ReactNode; scale?: number }) {
  const { spring } = useFluid();
  return <motion.div style={{ width: "fit-content" }} whileTap={{ scale }} transition={spring("snappy")}>{children}</motion.div>;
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

const BLUR = { thin: 12, regular: 24, thick: 40 } as const;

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

/** A translucent material: content behind it blurs through a tint of the surface colour. Solid when the reader asks for less transparency. */
export function Pane({ level = "regular", className = "", children }: { level?: "thin" | "regular" | "thick"; className?: string; children: ReactNode }) {
  const solid = useReducedTransparency();
  const style = solid
    ? { background: "var(--raised)" }
    : { background: "color-mix(in srgb, var(--surface) 70%, transparent)", backdropFilter: `blur(${BLUR[level]}px)`, WebkitBackdropFilter: `blur(${BLUR[level]}px)` };
  return <div data-kit-pane={level} className={className} style={style}>{children}</div>;
}
