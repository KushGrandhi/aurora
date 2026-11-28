---
title: Swiss poster
when: a bold International Typographic Style poster look, near-white with black and one red, a strict grid, hard rules and giant numerals, for rankings, comparisons and crisp decisions
tags: swiss, poster, international typographic style, grid, modernist, bold type, helvetica style, red and black, minimal, graphic design, clean, rules, numerals
pairs: form/ranking, form/reference, form/landing, motion/fluid
avoid: motion/stepped
kit: Bars, useFluid, Press, Counter, SearchTable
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

**Layout:**
- A `grid grid-cols-12 gap-x-5` page: a small label column (`md:col-span-3`) beside a giant headline (`md:col-span-9`, `text-[clamp(44px,8vw,120px)] leading-[0.88] font-bold tracking-[-0.04em]`).
- Hard rules: `border-b-[6px] border-ink` under the header, 1px rules between rows. No surface, no shadows, no rounded corners, no glass.
- Giant numerals for ranks and scores, `tabular-nums`, in the display face. Small labels uppercase with modest tracking (0.12em to 0.18em): the genre calls for it.
- Range inputs styled flat: a 2px black track and a square thumb.

**Motion character:** precise and spare. Rows slide to their new place on re-sort (a short spring with no bounce), bars resize, numbers roll; nothing fades in decoratively. Under reduced motion rows jump to their place at once.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| Rows that slide to their new rank | `useFluid` | `motion.li layout transition={spring("snappy")}` on every row; instant under reduced motion |
| A secondary comparison | `Bars` | `rows`, `label`, `value`, `format`, `highlight` for the leader. It draws tinted, softly rounded bars, so the poster's main bars are flat `div`s you draw: `h-8 bg-ink`, the leader `bg-accent`, `style={{ width: pct + "%" }}` |
| Sort buttons that give on press | `Press` | `scale={0.98}` around each flat, square button |
| Scores that roll when the weights change | `Counter` | `value`, `format={(n) => n.toFixed(1)}`; inside the display face at `text-6xl` |
| The full table at the end | `SearchTable` | `rows`, `columns` with `align: "right"` for numbers, `maxRows={20}` |

The shell is not a starter: write it as your `App.tsx` and put the form's layout in `Body.tsx`.

```tsx
import { useState } from "react";
import { motion } from "motion/react";
import { Press, useFluid } from "aurora/kit";
import Body from "./Body";

// Swiss poster: a 12-column grid, a label column beside a giant flush-left headline, a 6px rule, a ranked list that
// re-sorts with rows sliding to their place, then the form's layout. Black, white and one red; no radius.
const LABEL = "Index 2026 / Eight cities";
const HEADLINE = "Where to live next";
const ROWS = [{ name: "Zürich", value: 3, calm: 9 }, { name: "Lisbon", value: 7, calm: 6 }, { name: "Osaka", value: 6, calm: 8 }];
const SORTS = [{ key: "calm", label: "Calm" }, { key: "value", label: "Value" }] as const;

export default function App() {
  const [by, setBy] = useState<"calm" | "value">("calm");
  const { spring } = useFluid();
  const ranked = [...ROWS].sort((a, b) => b[by] - a[by]);
  return (
    <div className="min-h-screen bg-page font-body text-ink">
      <header className="mx-auto grid max-w-7xl grid-cols-12 gap-x-5 border-b-[6px] border-ink px-5 pb-6 pt-10 md:px-10">
        <p className="col-span-12 text-xs font-semibold uppercase tracking-[0.16em] md:col-span-3">{LABEL}</p>
        <h1 className="col-span-12 font-display text-[clamp(44px,8vw,120px)] font-bold leading-[0.88] tracking-[-0.04em] md:col-span-9">{HEADLINE}</h1>
      </header>
      <section className="mx-auto grid max-w-7xl grid-cols-12 gap-x-5 px-5 py-8 md:px-10">
        <div className="col-span-12 flex gap-2 md:col-span-3" role="group" aria-label="Rank by">
          {SORTS.map((s) => (
            <Press key={s.key} scale={0.98}>
              <button type="button" onClick={() => setBy(s.key)} aria-pressed={by === s.key}
                className={`border-2 border-ink px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] ${by === s.key ? "bg-ink text-page" : ""}`}>{s.label}</button>
            </Press>
          ))}
        </div>
        <ol className="col-span-12 md:col-span-9">
          {ranked.map((r, i) => (
            <motion.li key={r.name} layout transition={spring("snappy")} className="flex items-baseline gap-6 border-b border-ink py-3">
              <span className={`w-20 font-display text-6xl font-bold tabular-nums ${i === 0 ? "text-accent" : ""}`}>{i + 1}</span>
              <span className="text-2xl font-semibold">{r.name}</span>
            </motion.li>
          ))}
        </ol>
      </section>
      <main><Body /></main>
    </div>
  );
}
```

## Never

- More than one colour beyond black and white (red is the only accent).
- Centred layouts; type is flush left on the grid.
- Rounded cards, drop shadows or gradients.
- Bouncy or playful motion, or rows that fade out and in instead of sliding.
- Decorative icons; type and rules carry the page.

## Make it yours

- **The red** can become another single strong colour from the subject: Klein blue, signal orange, a team colour.
- **The headline** is the reader's question, set huge.
- **The grid** decides the rhythm: change the label column and the main column to fit your content.
- **The numerals** are whatever is ranked here; set the biggest one larger still.
- **The paper** can go black with white type for a night or sport subject.

## Example

`examples/ranking.md` (eight cities ranked by four weights; near-white, black, red, Archivo, hard rules, giant numerals).
