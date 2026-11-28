---
title: Blueprint
when: a technical engineering drawing look, white lines on deep blueprint blue with a drafting grid and mono labels, for how things are built, structures, architecture and systems
tags: blueprint, technical drawing, engineering, schematic, drafting, architecture, structure, bridge, construction, system diagram, mono, precise, plans
pairs: form/explainer, form/story, form/mechanism, motion/draw-on, motion/scroll-scrub
avoid: motion/stepped
kit: Surface, useScroll, span, EASE, Label, Glass, Metal, Stat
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

**Layout:**
- A hairline sheet frame (`border border-line`) inset 12 to 20px from the edge, a sheet strip along the top, a title block in the bottom corner. The title block is the one place for uppercase tracked mono.
- Parts are 1.5px strokes in `var(--ink)` with a faint fill (`color-mix(in oklab, var(--ink), transparent 92%)`); the important part in the accent.
- Labels in mono 12px with leader lines and dimension marks (`|←— 1,280 m —→|`); readouts are mono numbers in a hairline box, no fill.
- Buttons are outlined mono text; the active one is filled with the ink.

**Motion character:** drawn. Strokes reveal along their length in build order as the reader scrolls; flow is small accent dots running a path. 0.3 to 0.6 s on `EASE`, no bounce. Under reduced motion each part shows fully drawn at its step.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| The drafting grid behind the whole sheet | `Surface` | `kind="blueprint" scrim="all"`, as a layer in the sheet's `relative` root; the scrim keeps text legible |
| Strokes that draw in build order with the scroll | `useScroll`, `span` | `const s = useScroll()`; per part `k = span(s.position, from, to)` in one animation loop, written to `style.strokeDashoffset = 1 - k` on paths with `pathLength={1} strokeDasharray={1}` |
| A part drawn on first view, outside a story | `EASE` | `<motion.path initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease: EASE }} />` |
| Leader-line labels on a 3D model | `Label` | `at={[x, y, z]}`, `side="left"` or `"right"`; a dot, a leader and plain text, never on a moving part |
| A model on the drafting table | `Glass`, `Metal` | `<Glass opacity={0.12} />` for shells, `<Metal tone="steel" />` for the structure, inside a `Scene` |
| One readout in a hairline box | `Stat` | `label`, `value`, `note`, `size="md"`, inside `border border-line p-3 font-mono` |

The shell below is the starter's `App.tsx`, byte for byte: the sheet, grid, frame and title block, with the form's layout on the sheet.

```tsx
import { Surface } from "aurora/kit";
import Body from "./Body";

// Blueprint: a drafting sheet on deep blue, its grid behind everything, a hairline frame, the form's layout
// on the sheet, and a title block in the bottom corner like an engineering drawing.
const SHEET = { name: "General arrangement", number: "A-101", scale: "Not to scale", drawn: "Drafting office" };
const NOTE = "All dimensions in metres unless noted. Read with the schedule of parts.";

export default function App() {
  const cell = "border-l border-line px-3 py-2 first:border-l-0";
  return (
    <div className="relative min-h-screen bg-page font-body text-ink">
      <Surface kind="blueprint" scrim="all" />
      <div className="relative p-3 md:p-5">
        <div className="min-h-[calc(100vh-2.5rem)] border border-line">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2 font-mono text-xs uppercase tracking-[0.2em] text-ink-2">
            <span>Sheet {SHEET.number}</span>
            <span className="text-accent">{SHEET.name}</span>
          </div>
          <main>
            <Body />
          </main>
          <footer className="flex flex-col gap-4 border-t border-line p-4 md:flex-row md:items-end md:justify-between">
            <p className="max-w-md font-mono text-xs leading-relaxed text-muted">{NOTE}</p>
            <dl className="grid grid-cols-2 border border-line font-mono text-xs uppercase tracking-[0.12em] sm:grid-cols-4">
              <div className={cell}><dt className="text-muted">Title</dt><dd className="mt-1 text-ink">{SHEET.name}</dd></div>
              <div className={cell}><dt className="text-muted">Sheet</dt><dd className="mt-1 text-ink">{SHEET.number}</dd></div>
              <div className={cell}><dt className="text-muted">Scale</dt><dd className="mt-1 text-ink">{SHEET.scale}</dd></div>
              <div className={cell}><dt className="text-muted">Drawn</dt><dd className="mt-1 text-ink">{SHEET.drawn}</dd></div>
            </dl>
          </footer>
        </div>
      </div>
    </div>
  );
}
```

Inside the form's layout, draw the structure as SVG from numbers in a `geometry.ts`, and keep each part's `[from, to]` scroll range in a `BUILD` table there.

## Never

- Gradients, glow or soft shadows: a blueprint is flat line work.
- Rounded, bubbly components or filled cards.
- Labels on top of moving parts; dimension and leader lines keep them clear.
- More than one accent colour.
- Fills that hide the structure.
- Every part drawing at once: it reads as a loading screen, not a build.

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
