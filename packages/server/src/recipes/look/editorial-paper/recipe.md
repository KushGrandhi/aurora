---
title: Editorial paper
when: a calm, literary newspaper or magazine feature look on warm paper with serif type and one ink-red accent, for long reads, essays, histories and data journalism
tags: editorial, newspaper, magazine, paper, serif, print, journalism, essay, long read, literary, classic, calm, elegant, warm
pairs: form/story, form/what-if, form/reference, form/landing, motion/scroll-scrub, motion/draw-on
avoid: motion/stepped
kit: Surface, Reveal, Stagger
---
# Editorial paper

## When it fits

A story that should feel **considered and trustworthy**: a data feature, an essay, a history, a long read, a finding a newspaper would run. The mood is "hushed, literary, precise". It is the safest look when you are unsure, and the calmest, which is also its risk: give it a strong hook so it doesn't read as a document.

## How it works

**Palette:** warm paper and near-black ink, one burnt-orange or ink-red accent, muted blue and olive for categories.

```json
"palette": { "page": "#f3efe6", "ink": "#1b1a17", "accent": "#c2410c", "series": ["#c2410c", "#3f6c8f", "#8a8f2c"] }
```

**Fonts:** a high-contrast serif for display, a reading serif for body: `"fonts": { "display": "Fraunces", "body": "Source Serif 4" }`. Alternatives: Instrument Serif or Playfair Display over Newsreader or Literata.

**Surface:** `Surface kind="paper"` behind the page, faint. Hairline rules (`border-hair`) between parts, like column rules.

**Materials:** ink on paper. No glass, no glow, no shadows beyond `shadow-card` on the one floating thing. In 3D, matte `Paint` and dark `Metal`.

**Components:**
- A masthead line in small caps (section name, date) over a giant serif headline (`text-[clamp(3rem,8vw,7.5rem)] leading-[0.92] tracking-[-0.02em]`), then a standfirst in italic body type, `max-w-xl`.
- Body text 18 to 20px, `leading-relaxed`, about 65 characters a line.
- Numbers in the display face, `tabular-nums`; one enormous number per screen at most.
- Charts thin and quiet: hairline axes, the story's series in the accent and the rest in `muted`.
- Pull quotes in the display italic with a 2px accent rule beside them.
- An `ink` ground once, for the point; the table at the end on `surface`.

**Motion character:** slow and calm. Text reveals once on a gentle fade (`Reveal`, 0.6 to 0.9 s), charts draw on as the reader reaches them, nothing loops. The page itself stays still; only the data moves.

## Never

- A gradient, glow blobs or glass.
- Uppercase tracked labels on every heading (small caps once, in the masthead).
- Body text in the display face, or lines wider than about 70 characters.
- Stepped or jittery motion: it fights the calm.
- Pure white or pure black; the paper is warm.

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
