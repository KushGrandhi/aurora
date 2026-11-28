---
title: Picture book
when: a bright, friendly picture-book look for kids and families, sky blue, rounded type, chunky buttons and big simple shapes, playful and warm
tags: picture book, kids, children, playful, friendly, fun, school, family, cartoon, colourful, rounded, cute, beginner, simple, bright
pairs: form/what-if, form/explainer, form/story, motion/fluid, motion/stepped
avoid: form/monitor
kit: Grain, Boil, Press, Counter, useFluid, Draggable, Stagger, Paint
---
# Picture book

## When it fits

A page for **children, families or beginners**, or any subject that should feel warm and approachable: a kids' explainer, a personal habit calculator, a school topic, a first look at something hard. The mood is "warm, curious, playful". The genre is the illustrated children's book.

## How it works

**Palette:** sky blue page, deep navy ink, a tomato-red accent; series in bright primaries.

```json
"palette": { "page": "#bfe3ff", "ink": "#1b2a6b", "accent": "#c93512" }
```

**Fonts:** a rounded display, a rounded body: `"fonts": { "display": "Fredoka", "body": "Nunito" }`. Alternatives: Baloo 2, Quicksand, Gochi Hand for notes.

**Layout:**
- Flat colour with big simple shapes drawn in SVG (hills, clouds, waves) as layers behind the content.
- Cards rounded (`rounded-[28px]`) in a lighter tint of the page with a solid offset shadow (`shadow-[0_4px_0_color-mix(in_oklab,var(--ink),transparent_82%)]`) instead of a blur.
- A headline with one phrase on a tilted accent label (`inline-block -rotate-2 rounded-2xl bg-accent px-3 text-page`).
- Chunky round buttons (44px and up), navy for less and accent for more. Body text 17 to 19px, weight 600, short sentences.

**Motion character:** printed and springy. A faint warm grain makes the page feel like a printed book; the big picture's lines boil as if drawn in crayon. Taps squash, and only things the reader taps or throws bounce. Under reduced motion the boil and grain hold still and springs settle at once.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| A printed page, not a screen | `Grain` | `tone="warm" opacity={0.04}`, once |
| The big picture drawn in crayon | `Boil` | `amount={2}` around the main drawing only (12 fps); never around text or the page |
| Chunky buttons that squash on tap | `Press` | `scale={0.92}` around each round button |
| Big numbers that roll as they change | `Counter` | `value`, `format={(n) => String(n)}`; inside `font-display text-7xl` with the unit in heavy body type |
| A picture that fills on a spring, bouncing only when tapped | `useFluid` | `transition={spring("momentum")}` on what the tap changed, `spring("gentle")` elsewhere; instant under reduced motion |
| Something the reader throws into place | `Draggable` | `axis="x"`, `snaps` at the slots, `bounds`, `onSettle` |
| The opening arrives in turn | `Stagger` | `spring="gentle"` around headline, line and picture |
| A toy in 3D | `Paint` | `<Paint color="--accent" />` on soft, rounded geometry |

The shell is not a starter: write it as your `App.tsx` and put the form's layout in `Body.tsx`.

```tsx
import { useState } from "react";
import { motion } from "motion/react";
import { Boil, Counter, Grain, Press, useFluid } from "aurora/kit";
import Body from "./Body";

// Picture book: a printed sky-blue page with a hill behind, a headline with one phrase on a tilted label, a big
// crayon picture that boils, and chunky buttons that squash and change it. Then the form's layout.
const HEADLINE = { lead: "How many", label: "balloons", tail: "lift a cat?" };
const UNIT = "balloons";

export default function App() {
  const [n, setN] = useState(3);
  const { spring } = useFluid();
  const button = "grid h-14 w-14 place-items-center rounded-full font-display text-3xl text-page";
  return (
    <div className="relative min-h-screen overflow-hidden bg-page font-body font-semibold text-ink">
      <Grain tone="warm" opacity={0.04} />
      <svg aria-hidden className="absolute inset-x-0 bottom-0 h-48 w-full" viewBox="0 0 1200 200" preserveAspectRatio="none">
        <path d="M0 120 C300 40 600 180 1200 90 V200 H0 Z" style={{ fill: "color-mix(in oklab, var(--page), var(--ink) 12%)" }} />
      </svg>
      <header className="relative mx-auto grid max-w-5xl items-center gap-8 px-5 pt-10 md:grid-cols-[1fr_auto]">
        <h1 className="font-display text-[clamp(40px,6vw,72px)] leading-[1.05]">
          {HEADLINE.lead} <span className="inline-block -rotate-2 rounded-2xl bg-accent px-3 text-page">{HEADLINE.label}</span> {HEADLINE.tail}
        </h1>
        <div className="flex flex-col items-center gap-4">
          <Boil amount={2}>
            <svg viewBox="0 0 200 160" width={200} height={160} fill="none" stroke="var(--ink)" strokeWidth={3} strokeLinecap="round" role="img" aria-label={`${n} balloons`}>
              {Array.from({ length: n }, (_, i) => (
                <motion.circle key={i} initial={{ r: 0 }} animate={{ r: 16 }} transition={spring("momentum")} cx={30 + (i % 5) * 35} cy={40 + Math.floor(i / 5) * 36} fill="var(--accent)" />
              ))}
            </svg>
          </Boil>
          <div className="flex items-center gap-4">
            <Press scale={0.92}><button type="button" aria-label="One fewer" onClick={() => setN(Math.max(1, n - 1))} className={`${button} bg-ink`}>−</button></Press>
            <p className="font-display text-6xl"><Counter value={n} /> <span className="font-body text-lg font-extrabold">{UNIT}</span></p>
            <Press scale={0.92}><button type="button" aria-label="One more" onClick={() => setN(Math.min(10, n + 1))} className={`${button} bg-accent`}>+</button></Press>
          </div>
        </div>
      </header>
      <main className="relative"><Body /></main>
    </div>
  );
}
```

## Never

- Small text or thin weights.
- Dark, moody palettes or harsh contrast blocks.
- Sarcasm or jargon in the copy.
- Bounce on things nobody touched, or constant wiggling; the boil is the only motion that keeps going.
- `Boil` around text or a whole section: wrap the one big drawing.
- Emoji in place of a real drawing for the main picture (small emoji labels are fine).

## Make it yours

- **The page colour** comes from the subject's world: grass green for animals, sunset orange for space, sand for the beach.
- **The picture** is the subject's own object, drawn big and simple.
- **The words** speak to the age of the reader.
- **The accent** is the subject's warmest colour.
- **The buttons and controls** fit the action: tap to add, drag to fill, spin to choose.

## Example

`examples/water.md` (how much water is your day: sky blue, Fredoka over Nunito, chunky steppers, a tank filling layer by layer).
