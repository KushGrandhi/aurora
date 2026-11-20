---
title: Blueprint
when: a technical engineering drawing look, white lines on deep blueprint blue with a drafting grid and mono labels, for how things are built, structures, architecture and systems
tags: blueprint, technical drawing, engineering, schematic, drafting, architecture, structure, bridge, construction, system diagram, mono, precise, plans
pairs: form/explainer, form/story, form/mechanism, motion/draw-on, motion/scroll-scrub
avoid: motion/stepped
kit: Surface, Reveal, useScroll, span
---
# Blueprint

## When it fits

Something **built, assembled or engineered**: a bridge, a building, a circuit, a machine's layout, a software architecture, a process that flows. The mood is "precise, exact, drafted by hand". The genre is the engineering sheet: grid, title block, dimension lines.

## How it works

**Palette:** deep blueprint blue, pale chalk-white ink, one signal yellow for the thing that matters (the load, the current, the path).

```json
"palette": { "page": "#0f2a4a", "ink": "#e8eef6", "accent": "#ffd166" }
```

**Fonts:** mono for display and labels, a plain sans for reading: `"fonts": { "display": "IBM Plex Mono", "body": "IBM Plex Sans", "mono": "IBM Plex Mono" }`. Alternatives: Space Mono, JetBrains Mono.

**Surface:** `Surface kind="blueprint" scrim="all"` (the drafting grid; the scrim keeps text over it legible), or a drawn 20px grid pattern in `var(--line)` inside the SVG.

**Materials:** line, not fill. Parts are 1.5px strokes in `var(--ink)` with a faint fill (`color-mix(in oklab, var(--ink), transparent 92%)`); the important part in the accent. In 3D, `Glass` shells and wireframe-like `Metal` read as a model on the drafting table.

**Components:**
- A title block in a corner: sheet name, number, scale, drawn by, in uppercase mono with hairline cells. This is the one place uppercase tracking belongs.
- Labels in mono 12px with leader lines and dimension marks (`|←— 1,280 m —→|`).
- Readouts as mono numbers in boxes with a hairline border, no fill.
- Buttons as outlined mono text; the active one filled with the ink.

**Motion character:** drawn. Strokes reveal along their length (`pathLength`, `strokeDashoffset`) as the reader scrolls, part by part in build order; flow is small accent dots running a path. Precise timing: 0.3 to 0.6 s, `[0.22, 1, 0.36, 1]`, no bounce.

## Never

- Gradients, glow or soft shadows: a blueprint is flat line work.
- Rounded, bubbly components.
- Labels on top of moving parts; dimension and leader lines keep them clear.
- More than one accent colour.
- Fills that hide the structure.

## Make it yours

- **The ground** can change with the trade: cyanotype blue for engineering, black for electronics, pale vellum (`#f4f1e8` with blue ink) for architecture.
- **The accent** is what flows or bears load in your subject: yellow for force, red for heat, green for signal.
- **The title block** names your sheet, scale and subject.
- **The drawing** is your structure's real geometry, kept in a `geometry.ts` as numbers.
- **The build order** follows how the thing is really made.

## Example

`examples/blueprint.md` (a suspension bridge that draws itself as the reader scrolls, force dots running the cable).

## Starter

Design item `page`, files `App.tsx` (the drafting sheet, grid and title block), `Body.tsx` (the form's layout) and `content.ts` (its words and numbers).

- `App.tsx` anchor `const SHEET = { name: "General arrangement", number: "A-101", scale: "Not to scale", drawn: "Drafting office" };`: the title block (sheet name, number, scale); replace with your drawing's.
- `App.tsx` anchor `const NOTE = "All dimensions in metres unless noted. Read with the schedule of parts.";`: the drafting note along the bottom edge.

Each anchor is a whole line that occurs exactly once in `App.tsx`: use it as the `find` of an `editFile` edit and put your line in `replace`. `Body.tsx` and `content.ts` come from the form's skeleton; the form's `## Skeleton` section (in `start`'s result, and in the form's recipe) gives the shape to fill `content.ts` with.

The palette and fonts are on the view; change them with patch to fit the subject.
