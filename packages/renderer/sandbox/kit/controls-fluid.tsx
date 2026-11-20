import { useEffect, useId, useLayoutEffect, useRef, useState, type JSX, type KeyboardEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import { Pane, Press, useFluid, useFluidCss } from "./fluid-parts.tsx";

/**
 * Fluid controls (after Apple's): they answer on pointer-down, follow the pointer 1:1, animate on springs from wherever
 * they are (so they can be caught mid-flight), bounce only when thrown, and enter and leave along the same path.
 */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// ---------------------------------------------------------------- Segmented

/** A segmented control: the selection is a raised thumb that slides under the chosen option on a spring (no bounce). Arrow keys move it. */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label?: string }): JSX.Element {
  useFluidCss();
  const { spring } = useFluid();
  const track = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<T, HTMLButtonElement>());
  const [pos, setPos] = useState<{ x: number; w: number } | null>(null);

  // measure the chosen option (on change, and whenever the track resizes: fonts loading, a narrower screen)
  useLayoutEffect(() => {
    const measure = () => {
      const b = buttons.current.get(value);
      if (b) setPos((p) => (p && p.x === b.offsetLeft && p.w === b.offsetWidth ? p : { x: b.offsetLeft, w: b.offsetWidth }));
    };
    measure();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    if (ro && track.current) ro.observe(track.current);
    return () => ro?.disconnect();
  }, [value, options.length]);

  const choose = (v: T, focus = false) => {
    if (v !== value) onChange(v);
    if (focus) buttons.current.get(v)?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    const i = options.findIndex((o) => o.value === value);
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: options.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    choose(options[(to + options.length) % options.length].value, true);
  };

  return (
    <div ref={track} role="radiogroup" aria-label={label} onKeyDown={onKey} data-kit-segmented
      style={{ position: "relative", display: "inline-grid", gridAutoFlow: "column", gridAutoColumns: "1fr", padding: 2, borderRadius: 9, background: "var(--kit-track)", isolation: "isolate", maxWidth: "100%" }}>
      {pos && (
        <motion.div aria-hidden data-kit-thumb initial={false} animate={{ x: pos.x, width: pos.w }} transition={spring("default")}
          style={{ position: "absolute", top: 2, bottom: 2, left: 0, borderRadius: 7, background: "var(--kit-thumb)", boxShadow: "0 3px 8px rgba(0,0,0,.12), 0 3px 1px rgba(0,0,0,.04)", zIndex: -1 }} />
      )}
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} className="kit-focus"
            ref={(el) => { if (el) buttons.current.set(o.value, el); else buttons.current.delete(o.value); }}
            // respond on pointer-down, not on release
            onPointerDown={(e) => { if (e.button === 0) choose(o.value); }}
            onClick={() => choose(o.value)}
            style={{ appearance: "none", border: 0, background: "transparent", cursor: "pointer", padding: "6px 14px", borderRadius: 7, font: "inherit", fontSize: 13, fontWeight: on ? 600 : 500, lineHeight: "18px", letterSpacing: "-0.005em", color: on ? "var(--ink)" : "var(--ink-2)", whiteSpace: "nowrap", minWidth: 0, transition: "color .2s" }}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- Toggle

const SW = { w: 51, h: 31, knob: 27, wide: 33, pad: 2 } as const;
const TRAVEL = SW.w - 2 * SW.pad - SW.knob; // 20px

/**
 * A switch with its label. Tap or click it, press Space, or drag the knob: the knob follows the pointer 1:1 and on
 * release settles on the side it is nearer, on a spring. The knob widens while held, the moment the pointer goes down.
 */
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }): JSX.Element {
  useFluidCss();
  const { spring } = useFluid();
  const id = useId();
  const x = useMotionValue(on ? TRAVEL : 0); // knob travel, 0..TRAVEL
  const w = useMotionValue<number>(SW.knob);
  const anim = useRef<AnimationPlaybackControls | undefined>();
  const held = useRef<{ from: number; start: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);

  const settle = (to: boolean) => { anim.current?.stop(); anim.current = animate(x, to ? TRAVEL : 0, spring("default")); };
  const press = (down: boolean) => { animate(w, down ? SW.wide : SW.knob, spring("snappy")); };
  useEffect(() => { if (!held.current) settle(on); }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => anim.current?.stop(), []);

  const endDrag = () => {
    const h = held.current;
    held.current = null;
    press(false);
    if (!h || !h.moved) return; // a tap: the click that follows toggles
    swallowClick.current = true; // the click that follows this drag (same task) is not a tap
    setTimeout(() => { swallowClick.current = false; }, 0);
    const next = x.get() > TRAVEL / 2;
    settle(next);
    if (next !== on) onChange(next);
  };

  // when wide, the knob grows toward the middle, so its outer edge stays put on either side
  const left = useTransform<number, number>([x, w], ([xv, wv]) => SW.pad + xv * (1 - (wv - SW.knob) / TRAVEL));
  const fill = useTransform(x, (xv) => `color-mix(in srgb, var(--accent) ${Math.round((xv / TRAVEL) * 100)}%, var(--kit-switch-off))`);

  return (
    <label htmlFor={id} data-kit-toggle style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, width: "100%", cursor: "pointer", font: "inherit", color: "var(--ink)" }}>
      <span style={{ fontSize: 17, lineHeight: 1.3 }}>{label}</span>
      <motion.button id={id} type="button" role="switch" aria-checked={on} className="kit-focus"
        style={{ position: "relative", flex: "none", width: SW.w, height: SW.h, borderRadius: SW.h / 2, border: 0, padding: 0, cursor: "pointer", background: fill, touchAction: "none" }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          swallowClick.current = false;
          anim.current?.stop();
          e.currentTarget.setPointerCapture?.(e.pointerId);
          held.current = { from: e.clientX, start: x.get(), moved: false };
          press(true);
        }}
        onPointerMove={(e) => {
          const h = held.current;
          if (!h) return;
          if (e.buttons === 0) return endDrag(); // released somewhere we didn't hear it (outside the frame)
          const dx = e.clientX - h.from;
          if (!h.moved && Math.abs(dx) > 3) h.moved = true;
          // 1:1 with the pointer: while wide the knob's edge moves (TRAVEL - grow)/TRAVEL per unit of x, so scale up
          if (h.moved) x.set(clamp(h.start + (dx * TRAVEL) / (TRAVEL - (SW.wide - SW.knob)), 0, TRAVEL));
        }}
        onPointerUp={endDrag}
        onLostPointerCapture={endDrag}
        onPointerCancel={() => { held.current = null; press(false); settle(on); }}
        onClick={(e) => {
          e.preventDefault(); // the label forwards its own clicks here; don't let it re-fire
          if (swallowClick.current) { swallowClick.current = false; return; }
          onChange(!on);
        }}>
        <motion.span aria-hidden data-kit-knob
          style={{ position: "absolute", top: SW.pad, left, width: w, height: SW.knob, borderRadius: SW.knob / 2, background: "#fff", boxShadow: "0 3px 8px rgba(0,0,0,.15), 0 3px 1px rgba(0,0,0,.06)" }} />
      </motion.button>
    </label>
  );
}

// ---------------------------------------------------------------- Counter

function Digit({ d }: { d: number }) {
  const { spring } = useFluid();
  return (
    <span style={{ display: "inline-block", height: "1lh", overflow: "hidden", verticalAlign: "top" }}>
      <motion.span data-kit-digits style={{ display: "block" }} initial={false} animate={{ y: `${-d * 10}%` }} transition={spring("default")}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <span key={n} style={{ display: "block", height: "1lh" }}>{n}</span>)}
      </motion.span>
    </span>
  );
}

/**
 * A number whose digits roll to their new value, each on its own spring, in tabular figures so the width never jumps.
 * It inherits the font and size around it. `format` turns the number into text (default: `1,234`).
 */
export function Counter({ value, format = (n: number) => n.toLocaleString("en-US") }: { value: number; format?: (n: number) => string }): JSX.Element {
  const text = format(value);
  const chars = text.split("");
  return (
    <span data-kit-counter style={{ position: "relative", display: "inline-block", fontVariantNumeric: "tabular-nums", whiteSpace: "pre" }}>
      {/* the real text: sets the width and baseline, and is what assistive tech and copy-paste read */}
      <span data-kit-counter-text style={{ color: "transparent" }}>{text}</span>
      <span aria-hidden data-kit-roll style={{ position: "absolute", left: 0, top: 0, whiteSpace: "pre", pointerEvents: "none" }}>
        {chars.map((c, i) => {
          const key = chars.length - i; // keyed from the right, so units stay units when the number grows
          return /\d/.test(c) ? <Digit key={`d${key}`} d={Number(c)} /> : <span key={`s${key}`}>{c}</span>;
        })}
      </span>
    </span>
  );
}

// ---------------------------------------------------------------- Card

/**
 * A card made of material (a `Pane`): blurred, tinted, a bright top edge and a soft shadow, rounded 24px, no border.
 * With `onPress` it is a button: it lifts on hover, gives under the pointer the moment it goes down, and Enter or Space
 * presses it. Without, it stays still (only things you can press respond).
 */
export function Card({ children, onPress, className = "" }: { children: ReactNode; onPress?: () => void; className?: string }): JSX.Element {
  useFluidCss();
  const { spring } = useFluid();
  const radius = 24;
  const pane = (
    <Pane level="regular" className={className} style={{ position: "relative", borderRadius: radius, boxShadow: "inset 0 1px 0 var(--kit-edge), var(--kit-card-shadow)" }}>
      {children}
    </Pane>
  );
  if (!onPress) return <div data-kit-card style={{ borderRadius: radius }}>{pane}</div>;
  return (
    <Press block scale={0.98}>
      <motion.div data-kit-card role="button" tabIndex={0} className="kit-focus" initial="rest" whileHover="hover" animate="rest" variants={{ rest: { y: 0 }, hover: { y: -2 } }} transition={spring("snappy")}
        onClick={onPress}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPress(); }
        }}
        style={{ position: "relative", borderRadius: radius, cursor: "pointer" }}>
        <motion.div aria-hidden variants={{ rest: { opacity: 0 }, hover: { opacity: 1 } }} transition={spring("snappy")}
          style={{ position: "absolute", inset: 0, borderRadius: radius, boxShadow: "var(--kit-lift-shadow)", pointerEvents: "none" }} />
        {pane}
      </motion.div>
    </Press>
  );
}
