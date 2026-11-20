---
title: Draw-on
when: lines and strokes that draw themselves on, a diagram, map route, chart line or handwriting appearing stroke by stroke as the reader scrolls or a step begins
tags: draw on, line drawing, strokes, handwriting, sketch, path animation, svg, diagram builds, map route, chart line, signature, outline, ink
pairs: look/blueprint, look/editorial-paper, look/field-guide, form/explainer, form/story
avoid: look/brutalist
kit: useScroll, span, Reveal
---
# Draw-on

## When it fits

Something that is **built, traced or written**: a technical drawing assembling part by part, a route across a map, a chart line arriving as its story is told, a signature, a hand-drawn diagram. The reader watches the structure form in the order it is made.

## How it works

**The trick:** give each SVG path `pathLength={1}`, `strokeDasharray={1}` and set `strokeDashoffset` from 1 (hidden) to 0 (drawn). It works for any path length without measuring.

```tsx
<path d={d} pathLength={1} strokeDasharray={1} style={{ strokeDashoffset: 1 - k }} fill="none" stroke="var(--ink)" />
```

**What drives `k`:**
- **Scroll:** in a story, `k = span(s.position, from, to)` for each part, from `const s = useScroll()`, written in one animation loop straight to the elements (`el.style.strokeDashoffset = …`), no React state per frame. Keep each part's `[from, to]` in a `BUILD` table in `geometry.ts`.
- **A step or first view:** animate `pathLength` from 0 to 1 with `motion` (`<motion.path initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} />`) when the step begins or the drawing enters.

**Order:** draw in build order (ground, then towers, then the cable, then the hangers), one part leading and the next following with a short overlap. Fills and labels fade in after their stroke completes.

**Timing:** 0.4 to 1.2 s per stroke, `[0.22, 1, 0.36, 1]`, no bounce. Long paths draw slower so the speed along the line looks constant.

**Reduced motion:** show each part fully drawn at its step, with a short fade instead of the stroke.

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
