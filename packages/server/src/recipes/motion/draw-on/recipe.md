---
title: Draw-on
when: lines and strokes that draw themselves on, a diagram, map route, chart line or handwriting appearing stroke by stroke as the reader scrolls or a step begins
tags: draw on, line drawing, strokes, handwriting, sketch, path animation, svg, diagram builds, map route, chart line, signature, outline, ink
pairs: look/blueprint, look/editorial-paper, look/field-guide, form/explainer, form/story
avoid: look/brutalist
kit: useScroll, span, useFluid, EASE, Boil
---
# Draw-on

## When it fits

Something that is **built, traced or written**: a technical drawing assembling part by part, a route across a map, a chart line arriving as its story is told, a signature, a hand-drawn diagram. The reader watches the structure form in the order it is made.

## How it works

**The trick:** give each SVG path `pathLength={1}` and `strokeDasharray={1}`, and set `strokeDashoffset` from 1 (hidden) to 0 (drawn). It works for any path length without measuring.

**Order:** draw in build order (ground, then towers, then the cable, then the hangers), one part leading and the next following with a short overlap. Fills and labels fade in after their stroke completes. Keep each part's `[from, to]` in a `BUILD` table in `geometry.ts`.

**Timing:** 0.4 to 1.2 s per stroke on `EASE`, no bounce. Long paths draw slower so the speed along the line looks constant.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| Strokes driven by the scroll | `useScroll`, `span` | `const s = useScroll()`; per part `k = span(s.position, from, to)` in a story (outside one, `span(s.progress, a, b)` with 0..1 ranges), in one animation loop, written to `el.style.strokeDashoffset = String(1 - k)`; no React state per frame |
| A stroke drawn when its step begins or it enters | `EASE` | `<motion.path initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: EASE }} />` |
| Reduced motion: drawn, with a short fade | `useFluid` | `const { reduced } = useFluid()`; when `reduced`, animate `opacity` 0 to 1 over 0.2 s instead of `pathLength` |
| A hand-drawn line that stays alive once drawn | `Boil` | `amount={1}` around a small drawing (a signature, an icon), never a chart or a map |

Under reduced motion `useScroll` snaps to steps, so each part shows fully drawn at its step; first-view strokes fade in instead of drawing.

```tsx
import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { EASE, span, useFluid, useScroll } from "aurora/kit";

// Two ways to draw a stroke. The route draws with the scroll: one loop reads the live scroll value and writes each
// part's dash offset. The underline draws once when it enters, or fades in under reduced motion.
const BUILD: Record<string, [number, number]> = { coast: [0, 1], route: [1, 2.5], harbour: [2.5, 3] };
const PATHS: Record<string, string> = { coast: "M10 140 C80 120 120 160 200 130", route: "M30 120 C70 60 130 60 180 40", harbour: "M175 45 l10 -10 l10 10" };

export default function Route() {
  const s = useScroll();
  const { reduced } = useFluid();
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      for (const [part, [a, b]] of Object.entries(BUILD)) {
        const el = svg.current?.querySelector<SVGPathElement>(`[data-part="${part}"]`);
        if (el) el.style.strokeDashoffset = String(1 - span(s.position, a, b));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <svg ref={svg} viewBox="0 0 210 170" className="h-auto w-full" role="img" aria-label="The route from the coast to the harbour">
      {Object.entries(PATHS).map(([part, d]) => (
        <path key={part} data-part={part} d={d} pathLength={1} strokeDasharray={1} style={{ strokeDashoffset: 1 }} fill="none" stroke={part === "route" ? "var(--accent)" : "var(--ink)"} strokeWidth={1.5} />
      ))}
      <motion.path d="M20 160 H190" fill="none" stroke="var(--ink-2)" strokeWidth={1}
        initial={reduced ? { opacity: 0 } : { pathLength: 0 }} whileInView={reduced ? { opacity: 1 } : { pathLength: 1 }} viewport={{ once: true }}
        transition={reduced ? { duration: 0.2 } : { duration: 0.8, ease: EASE }} />
    </svg>
  );
}
```

## Never

- Draw-on for text the reader must read now; draw the diagram, set the words.
- Everything drawing at once: it reads as a loading screen.
- Re-draw on every re-render or filter change.
- Draw a chart line in a way that suggests a trend before the data says so.
- Flat boxes and lines for a physical object (build it in 3D instead).

## Make it yours

- **The order** is how your subject is really made or travelled.
- **The stroke** fits the look: a 1.5px drafting line for a blueprint, a brushy wider stroke for a field guide, a fine ink line for editorial.
- **The pacing**: the part that matters most draws slowest, or alone.
- **What follows the stroke**: a label, a fill, flow dots, a number.
- **The trigger**: scroll for a story, a step for an explainer, first view for a landing page.

## Example

`examples/blueprint.md` (a bridge drawn part by part with `span(s.position, from, to)` from one animation loop).
