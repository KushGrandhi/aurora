---
title: Swiss poster
when: a bold International Typographic Style poster look, near-white with black and one red, a strict grid, hard rules and giant numerals, for rankings, comparisons and crisp decisions
tags: swiss, poster, international typographic style, grid, modernist, bold type, helvetica style, red and black, minimal, graphic design, clean, rules, numerals
pairs: form/ranking, form/reference, form/landing, motion/fluid
avoid: motion/stepped
kit: Bars, Reveal
---
# Swiss poster

## When it fits

A **crisp decision or comparison**: rankings, scores, who leads, a list that re-sorts. Also a confident landing page. The mood is "direct, rational, loud in one place". The genre is the 1960s Swiss concert poster: a 12-column grid, flush-left type, hard black rules.

## How it works

**Palette:** near-white, true black, one red. Categories, if needed, in black, red and two greys.

```json
"palette": { "page": "#fafaf8", "ink": "#111111", "accent": "#e4002b" }
```

**Fonts:** a grotesque at heavy weight, with its narrow cut for body: `"fonts": { "display": "Archivo", "body": "Archivo Narrow" }`. Alternatives: Inter Tight, Hanken Grotesk, Instrument Sans.

**Surface:** none. Flat paper. Structure comes from the grid and the rules.

**Materials:** solid ink. No shadows, no rounded corners, no glass.

**Components:**
- A `grid grid-cols-12 gap-x-5` page. A small label column (`md:col-span-3`) beside a giant headline (`md:col-span-9`, `text-[clamp(44px,8vw,120px)] leading-[0.88] font-bold tracking-[-0.04em]`).
- Hard rules: `border-b-[6px] border-ink` under the header, 1px rules between rows.
- Giant numerals for ranks and scores, `tabular-nums`, in the display face.
- Bars as flat blocks with square ends, split by category colour, labelled in the narrow face.
- Range inputs styled flat: a 2px black track and a square thumb.
- Small labels uppercase with modest tracking (0.12em to 0.18em): the genre calls for it.

**Motion character:** precise and spare. Rows slide to their new place on re-sort (a short spring with no bounce), bars resize; nothing fades in decoratively. 0.2 to 0.35 s.

## Never

- More than one colour beyond black and white (red is the only accent).
- Centred layouts; type is flush left on the grid.
- Rounded cards, drop shadows or gradients.
- Bouncy or playful motion.
- Decorative icons; type and rules carry the page.

## Make it yours

- **The red** can become another single strong colour from the subject: Klein blue, signal orange, a team colour.
- **The headline** is the reader's question, set huge.
- **The grid** decides the rhythm: change the label column and the main column to fit your content.
- **The numerals** are whatever is ranked here; set the biggest one larger still.
- **The paper** can go black with white type for a night or sport subject.

## Example

`examples/ranking.md` (eight cities ranked by four weights; near-white, black, red, Archivo, hard rules, giant numerals).
