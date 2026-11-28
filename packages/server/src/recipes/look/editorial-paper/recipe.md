---
title: Editorial paper
when: a calm, literary newspaper or magazine feature look on warm paper with serif type and one ink-red accent, for long reads, essays, histories and data journalism
tags: editorial, newspaper, magazine, paper, serif, print, journalism, essay, long read, literary, classic, calm, elegant, warm
pairs: form/story, form/what-if, form/reference, form/landing, motion/scroll-scrub, motion/draw-on
avoid: motion/stepped
kit: Surface, Reveal, Stagger, useScroll, span, Bars, Counter
---
# Editorial paper

## When it fits

A story that should feel **considered and trustworthy**: a data feature, an essay, a history, a long read, a finding a newspaper would run. The mood is "hushed, literary, precise". It is the calmest look, which is also its risk: give it a strong hook so it doesn't read as a document.

## How it works

**Palette:** warm paper and near-black ink, one burnt-orange or ink-red accent, muted blue and olive for categories.

```json
"palette": { "page": "#f3efe6", "ink": "#1b1a17", "accent": "#c2410c", "series": ["#c2410c", "#3f6c8f", "#8a8f2c"] }
```

**Fonts:** a high-contrast serif for display, a reading serif for body: `"fonts": { "display": "Fraunces", "body": "Source Serif 4" }`. Alternatives: Instrument Serif or Playfair Display over Newsreader or Literata.

**Layout:**
- A masthead line in small caps (section name, date) over hairline rules, then a giant serif headline (`text-[clamp(3rem,8vw,7.5rem)] leading-[0.92] tracking-[-0.02em]`) and an italic standfirst, `max-w-xl`.
- Body text 18 to 20px, `leading-relaxed`, about 65 characters a line; hairline rules (`border-hair`) between parts, like column rules.
- Pull quotes in the display italic with a 2px accent rule beside them; an `ink` ground once, for the point; the table at the end on `surface`.
- Ink on paper: no glass, no glow, no shadow beyond `shadow-card` on the one floating thing. In 3D, matte `Paint` and dark `Metal`.

**Motion character:** slow and calm. Text reveals once on a gentle fade, charts draw on as the reader reaches them, nothing loops. The page stays still; only the data moves. Under reduced motion the charts show drawn.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| Faint paper behind the whole page | `Surface` | `kind="paper"` as a layer in the `relative` root, so nothing clips the form's sticky parts |
| Text that arrives once, on a gentle fade | `Reveal` | default tween (0.6 s on `EASE`), `y={12}`; once per section, never per line |
| The opening, in one orchestrated entrance | `Stagger` | `gap={0.08}` around masthead, headline and standfirst |
| A chart line that draws as the reader reaches it | `useScroll`, `span` | `k = span(s.position, from, to)` read in an animation loop; `strokeDashoffset = 1 - k` on a `pathLength={1}` path |
| Quiet ranked bars: the story's row in the accent, the rest muted | `Bars` | `rows`, `label`, `value`, `format`, `highlight={(r) => r.id === STORY}` |
| One enormous number per screen | `Counter` | `value`, `format`; inside the display face at `text-[clamp(4rem,14vw,12rem)]`, so it rolls once when the step changes |

The shell below is the starter's `App.tsx`, byte for byte: the paper, the masthead and the colophon around the form's layout.

```tsx
import { Surface } from "aurora/kit";
import Body from "./Body";

// Editorial paper: warm paper, a masthead in small caps over hairline rules, the form's layout in the middle,
// and a colophon at the foot. The paper texture sits behind the page, so nothing clips sticky parts of the form.
const MASTHEAD = { section: "The Long Read", date: "Thursday edition" };
const COLOPHON = "Reporting and graphics by the data desk. Figures as published; sources listed at the end.";

export default function App() {
  return (
    <div className="relative min-h-screen bg-page font-body text-ink">
      <Surface kind="paper" />
      <div className="relative">
        <header className="mx-auto max-w-6xl px-5 pt-6 md:px-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink pb-2">
            <span className="font-display text-sm uppercase tracking-[0.18em]">{MASTHEAD.section}</span>
            <span className="text-sm italic text-ink-2">{MASTHEAD.date}</span>
          </div>
          <div className="mt-1 border-b border-hair" />
        </header>
        <main>
          <Body />
        </main>
        <footer className="mx-auto max-w-6xl px-5 pb-12 pt-8 md:px-10">
          <div className="border-t border-hair pt-4">
            <p className="max-w-2xl text-sm italic leading-relaxed text-muted">{COLOPHON}</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
```

## Never

- A gradient, glow blobs or glass.
- Uppercase tracked labels on every heading (small caps once, in the masthead).
- Body text in the display face, or lines wider than about 70 characters.
- Stepped or jittery motion: it fights the calm.
- Pure white or pure black; the paper is warm.
- Several numbers competing on one screen: one enormous number, the rest in body type.

## Make it yours

- **The accent** comes from the subject: forest green for a nature story, ink blue for the sea, oxblood for wine.
- **The paper** can lean cooler (newsprint grey `#eceae4`) or warmer (cream) for the era.
- **The masthead** names your section and date, not the starter's.
- **The serif pair** can shift: Libre Caslon for archival, Instrument Serif for fashion, Literata for science.
- **The signature moment** is yours: a chart that becomes the object, one number across the page.

## Example

`examples/data-story.md` (bike trips: warm paper, Fraunces over Source Serif, a burnt-orange accent, a screen-sized number, a pinned chart, a reel, an ink ground).

## Starter

Design item `page`, files `App.tsx` (the paper, masthead and colophon), `Body.tsx` (the form's layout) and `content.ts` (its words and numbers).

- `App.tsx` anchor `const MASTHEAD = { section: "The Long Read", date: "Thursday edition" };`: the section name and date line over the page; replace with your own.
- `App.tsx` anchor `const COLOPHON = "Reporting and graphics by the data desk. Figures as published; sources listed at the end.";`: the closing line at the foot of the page.

Each anchor is a whole line that occurs exactly once in `App.tsx`: use it as the `find` of an `editFile` edit and put your line in `replace`. `Body.tsx` and `content.ts` come from the form's skeleton; the form's `## Skeleton` section (in `start`'s result, and in the form's recipe) gives the shape to fill `content.ts` with.

The palette and fonts are on the view; change them with patch to fit the subject.
