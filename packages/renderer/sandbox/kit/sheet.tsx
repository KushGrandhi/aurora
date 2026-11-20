import { useEffect, useRef, useState, type JSX, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import { SPRINGS, nearest, physical, project, rubberband } from "./fluid.ts";
import { Pane, useFluid, useFluidCss, velocityTracker } from "./fluid-parts.tsx";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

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
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onLostPointerCapture={() => { if (held.current) onPointerUp(); }} onPointerCancel={() => { if (held.current) { held.current = null; settleOn(nearestIndex()); } }}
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
