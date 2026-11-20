import { useEffect, useId, useLayoutEffect, useRef, useState, type JSX, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import { SPRINGS, nearest, physical, project, rubberband } from "./fluid.ts";
import { Pane, Press, useFluid, useFluidCss, velocityTracker } from "./fluid-parts.tsx";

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
          const dx = e.clientX - h.from;
          if (!h.moved && Math.abs(dx) > 3) h.moved = true;
          if (h.moved) x.set(clamp(h.start + dx, 0, TRAVEL)); // 1:1 with the pointer
        }}
        onPointerUp={() => {
          const h = held.current;
          held.current = null;
          press(false);
          if (!h || !h.moved) return; // a tap: the click that follows toggles
          swallowClick.current = true; // the click that follows this drag (same task) is not a tap
          setTimeout(() => { swallowClick.current = false; }, 0);
          const next = x.get() > TRAVEL / 2;
          settle(next);
          if (next !== on) onChange(next);
        }}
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

// ---------------------------------------------------------------- Sheet

/**
 * The part of the design's own document the reader can see, as a band of its height. A design card grows with its
 * content, so on a tall card `position: fixed` spans far more than the screen; invisible fixed bands watched by an
 * IntersectionObserver measure against the reader's real screen, even inside the frame. null until measured.
 */
function useVisibleSpan(active: boolean): { top: number; height: number } | null {
  const [span, setSpan] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    if (!active) return;
    if (typeof IntersectionObserver !== "function") { setSpan({ top: 0, height: innerHeight }); return; }
    const box = document.createElement("div");
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = "position:fixed;inset:0;pointer-events:none;opacity:0;z-index:-1;overflow:hidden";
    document.body.appendChild(box);
    const rects = new Map<Element, { top: number; bottom: number } | null>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) rects.set(e.target, e.isIntersecting && e.intersectionRect.height > 0 ? { top: e.intersectionRect.top, bottom: e.intersectionRect.bottom } : null);
      let top = Infinity, bottom = -Infinity;
      for (const r of rects.values()) if (r) { top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); }
      const next = bottom > top ? { top: Math.round(top), height: Math.round(bottom - top) } : { top: 0, height: innerHeight };
      setSpan((s) => (s && Math.abs(s.top - next.top) < 2 && Math.abs(s.height - next.height) < 2 ? s : next));
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    for (let y = 0; y < innerHeight; y += 100) {
      const b = document.createElement("div");
      b.style.cssText = `position:absolute;left:0;width:1px;top:${y}px;height:${Math.min(100, innerHeight - y)}px`;
      box.appendChild(b);
      io.observe(b);
    }
    return () => { io.disconnect(); box.remove(); };
  }, [active]);
  return active ? span : null;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';
const EDGE = 12; // px from the visible edge at which a drag lets go
const INTERACTIVE = 'a, button, input, select, textarea, label, [role="switch"], [role="radio"], [role="button"], [contenteditable="true"], [data-no-drag]';

/**
 * A bottom sheet, drawn inside the design over the part of it the reader can see. It rises from the bottom edge to its
 * first detent and leaves the same way. Drag it by its top (or any non-interactive part while its content is scrolled
 * to the top): it follows the pointer, rubber-bands above the highest detent, and on release projects its momentum to
 * the nearest detent (or closes, if thrown down), on a spring that bounces only after a flick. `detents` are fractions
 * of the visible height, lowest first (default `[0.5, 0.92]`). The grabber is a button that steps through the detents.
 * Esc or a click on the dimmed page closes it; while open, focus stays inside and the page behind is inert; on close,
 * focus returns to whatever opened it.
 */
export function Sheet({ open, onClose, detents = [0.5, 0.92], children }: { open: boolean; onClose: () => void; detents?: number[]; children: ReactNode }): JSX.Element {
  useFluidCss();
  const { reduced } = useFluid();
  const stops = [...detents].map((d) => clamp(d, 0.1, 1)).sort((a, b) => a - b);
  const [mounted, setMounted] = useState(open);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [detent, setDetent] = useState<number | null>(null); // the settled detent, or null while moving
  const span = useVisibleSpan(mounted);
  const H = span?.height ?? 0;
  const max = stops[stops.length - 1];
  const sheetH = max * H;
  const yAt = (i: number) => (max - stops[i]) * H;
  const closedY = sheetH + 24; // fully below the edge, shadow included

  const y = useMotionValue(10_000);
  const fade = useMotionValue(reduced ? 0 : 1);
  const anim = useRef<AnimationPlaybackControls | undefined>();
  const closing = useRef(false);
  const opener = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const held = useRef<{ from: number; start: number; moved: boolean; handle: boolean } | null>(null);
  const track = useRef(velocityTracker());
  const spanRef = useRef(span);
  spanRef.current = span;
  const geo = useRef({ H, closedY, ys: stops.map((_, i) => yAt(i)) });
  geo.current = { H, closedY, ys: stops.map((_, i) => yAt(i)) };

  const scrim = useTransform(y, (v) => {
    const { closedY: c, ys } = geo.current;
    if (!c) return 0;
    return 0.35 * clamp((c - v) / Math.max(1, c - ys[0]), 0, 1);
  });

  // springs: bounce only when a throw carried momentum; velocity (px/s) carries into the spring
  const springTo = (to: number, velocity = 0, done?: () => void) => {
    anim.current?.stop();
    setDetent(null);
    if (reduced) { y.set(to); done?.(); return; }
    const flick = Math.abs(velocity) > 500;
    anim.current = animate(y, to, { ...physical(flick ? SPRINGS.momentum : SPRINGS.default), velocity, onComplete: done });
  };
  const settleOn = (i: number, velocity = 0) => springTo(geo.current.ys[i], velocity, () => setDetent(i));
  const leave = (velocity = 0) => {
    if (closing.current) return;
    closing.current = true;
    const finish = () => { closing.current = false; setMounted(false); setDetent(null); };
    if (reduced) { anim.current?.stop(); animate(fade, 0, { ...SPRINGS.default, onComplete: finish }); return; }
    springTo(geo.current.closedY, velocity, finish);
  };

  // open: mount, remember the opener; close: leave along the way it came, then unmount
  useEffect(() => {
    if (open) {
      if (!mounted) { opener.current = document.activeElement as HTMLElement | null; setMounted(true); }
      else if (closing.current) { closing.current = false; if (reduced) animate(fade, 1, SPRINGS.default); settleOn(0); } // caught on its way out
    } else if (mounted) leave();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // the portal host: a layer of the design's own document, above everything
  useEffect(() => {
    if (!mounted) return;
    if (!opener.current) opener.current = document.activeElement as HTMLElement | null;
    const el = document.createElement("div");
    el.setAttribute("data-kit-sheet-layer", "");
    document.body.appendChild(el);
    setHost(el);
    return () => {
      el.remove();
      setHost(null);
      const back = opener.current;
      opener.current = null;
      if (back && back.isConnected) back.focus({ preventScroll: true });
    };
  }, [mounted]);

  // first measurement: rise from the bottom edge to the first detent
  const risen = useRef(false);
  useEffect(() => {
    if (!mounted) { risen.current = false; return; }
    if (!span || !host) return;
    if (!risen.current) {
      risen.current = true;
      y.set(closedY);
      if (reduced) { y.set(yAt(0)); fade.set(0); animate(fade, 1, SPRINGS.default); setDetent(0); }
      else settleOn(0);
      requestAnimationFrame(() => (panel.current?.querySelector<HTMLElement>(FOCUSABLE) ?? panel.current)?.focus({ preventScroll: true }));
    } else if (detent !== null) y.set(yAt(detent)); // the visible part changed size: stay on the same detent
  }, [mounted, span?.height, host]); // eslint-disable-line react-hooks/exhaustive-deps

  // the page behind is inert while the sheet is up
  useEffect(() => {
    if (!host || !open) return;
    const others = Array.from(document.body.children).filter((c) => c !== host && !c.hasAttribute("inert")) as HTMLElement[];
    for (const o of others) o.setAttribute("inert", "");
    return () => { for (const o of others) o.removeAttribute("inert"); };
  }, [host, open]);

  // Esc closes
  useEffect(() => {
    if (!mounted || !open) return;
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); onClose(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mounted, open, onClose]);

  useEffect(() => () => anim.current?.stop(), []);

  // Tab and Shift+Tab wrap inside the sheet (inert alone would let focus leave the frame)
  const trap = (e: KeyboardEvent) => {
    if (e.key !== "Tab" || !panel.current) return;
    const f = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!f.length) { e.preventDefault(); return; }
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const band = (raw: number) => (raw < 0 ? rubberband(raw, geo.current.H || 1) : raw); // resist above the top detent

  const release = (v: number) => {
    const { ys, closedY: c } = geo.current;
    const target = nearest([...ys, c], y.get() + project(v));
    if (target === c) { leave(v); onClose(); return; }
    settleOn(ys.indexOf(target), v);
  };

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const t = e.target as HTMLElement;
    const handle = !!t.closest("[data-kit-sheet-handle]");
    if (!handle && (t.closest(INTERACTIVE) || (content.current && content.current.contains(t) && content.current.scrollTop > 0))) return;
    anim.current?.stop(); // catch it mid-flight
    setDetent(null);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    held.current = { from: e.clientY, start: y.get(), moved: false, handle };
    track.current.reset(e.clientY);
  };
  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    const h = held.current;
    if (!h) return;
    if (e.buttons === 0) { onPointerUp(); return; } // the release happened somewhere we didn't hear it
    // Past the frame's edge the pointer stops reaching the design (its release too), so reaching the edge of the
    // visible part lets go there.
    const sp = spanRef.current;
    if (h.moved && sp && (e.clientY <= sp.top + EDGE || e.clientY >= sp.top + sp.height - EDGE)) { track.current.add(e.clientY); y.set(band(h.start + e.clientY - h.from)); onPointerUp(); return; }
    track.current.add(e.clientY);
    const dy = e.clientY - h.from;
    if (!h.moved && Math.abs(dy) > 3) h.moved = true;
    if (h.moved) y.set(band(h.start + dy));
  };
  const onPointerUp = () => {
    const h = held.current;
    held.current = null;
    if (!h) return;
    // a tap on the grabber steps through the detents (handled here: the capture sends its click to the sheet)
    if (!h.moved) { if (h.handle) step(); else settleOn(nearestIndex()); return; }
    release(track.current.velocity());
  };
  const nearestIndex = () => { const { ys } = geo.current; return ys.indexOf(nearest(ys, y.get())); };
  const step = () => settleOn(((detent ?? nearestIndex()) + 1) % stops.length);

  const layer = mounted && host && span
    ? createPortal(
      <motion.div style={{ opacity: fade, position: "fixed", inset: 0, zIndex: 2147483000, pointerEvents: "none" }}>
        <motion.div aria-hidden data-kit-sheet-scrim onClick={onClose} style={{ position: "fixed", inset: 0, background: "#000", opacity: scrim, pointerEvents: open ? "auto" : "none" }} />
        <div style={{ position: "fixed", left: 0, right: 0, top: span.top, height: span.height, overflow: "hidden", pointerEvents: "none" }}>
          <motion.div ref={panel} role="dialog" aria-modal="true" tabIndex={-1} data-kit-sheet data-detent={detent ?? undefined} onKeyDown={trap}
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onLostPointerCapture={() => { if (held.current?.moved) onPointerUp(); }} onPointerCancel={() => { if (held.current) { held.current = null; settleOn(nearestIndex()); } }}
            style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: sheetH, y, margin: "0 auto", maxWidth: 720, pointerEvents: "auto", outline: "none" }}>
            <Pane level="thick" style={{ height: "100%", display: "flex", flexDirection: "column", borderRadius: "28px 28px 0 0", boxShadow: "inset 0 1px 0 var(--kit-edge), 0 -8px 40px rgba(0,0,0,.18)" }}>
              <div style={{ flex: "none", display: "flex", justifyContent: "center", padding: "6px 0 2px", touchAction: "none", cursor: "grab" }}>
                <button type="button" data-kit-sheet-handle aria-label="Resize sheet" className="kit-focus"
                  onClick={(e) => { if (e.detail === 0) step(); }} // keyboard (Enter, Space); pointer taps are handled on release
                  style={{ appearance: "none", border: 0, background: "transparent", padding: "8px 24px", borderRadius: 8, cursor: "grab", touchAction: "none" }}>
                  <span style={{ display: "block", width: 36, height: 5, borderRadius: 3, background: "color-mix(in srgb, var(--ink) 28%, transparent)" }} />
                </button>
              </div>
              <div ref={content} style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "4px 20px 24px", overscrollBehavior: "contain" }}>{children}</div>
            </Pane>
          </motion.div>
        </div>
      </motion.div>,
      host,
    )
    : null;
  return <>{layer}</>;
}
