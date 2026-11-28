---
title: Silent film
when: a projected picture in a 4:3 gate, monochrome or toned, alive with gate weave, flicker, dust and scratches, with words on framed intertitle cards, for history and biography, early technology, period stories of the 1890s to 1930s, slapstick explainers and chapter narratives
tags: silent, film, cinema, intertitle, 1920s, vintage, period, history, biography, black and white, sepia, projector, chapters, old, early
pairs: form/story, form/explainer, form/reference, motion/stepped
avoid: form/monitor, form/inspector, motion/continuous, motion/scroll-scrub
kit: Grain, Film, Iris, TitleCard, Press
---
# Silent film

## When it fits

A story told best as a sequence of short title cards: a history or biography, how an early technology began, a period story (1890s–1930s), a comic step-by-step, a mystery in chapters, quotes and testimony. The mood is "the lights go down and the projector starts". It suits poorly for live data, colour-dependent charts (it is monochrome by nature), long reading, modern products and medical or safety content, where the flicker would be wrong.

## How it works

**Palette:** a black theatre (`#0a0908`) with warm silver ink; one amber accent, used like a tinted band. The screens stay dark on any stage.

```json
"palette": { "page": "#0a0908", "ink": "#ece6d6", "accent": "#d9a441", "series": ["#d9a441", "#9c968a", "#b5656b"] }
```

**Fonts:** `"fonts": { "display": "Limelight", "body": "Old Standard TT" }`. Alternatives: Cinzel over Cormorant Garamond. Never wood-type or brush scripts: real 1920s cards did not use them.

**Layout:** a centred column of gates about 760px wide, alternating picture, intertitle, picture. Pictures are your own SVG drawings in greys in a `position: relative; aspect-ratio: 4/3` box (the tint grades them). Controls sit outside the gate as plain uppercase projectionist buttons.

**Motion character:** stepped at 18fps: the whole gate weaves, exposure flickers, dust and a wandering scratch come and go. Cuts are hard; the only transitions are the iris and fades to black. Under reduced motion weave, flicker, dust and the iris stop; the vignette, tint and a still grain remain.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| The gate: 4:3, soft corners, vignette, black surround | `Film` | `tint="sepia"` for the opening; default `aspect="4:3"`, `weave={1}`, `flicker={1}` |
| Weave, flicker, dust, hairs and scratches | `Film` | built in, held 18fps steps; still under reduced motion |
| Tint or tone, never a sepia filter | `Film` | `tint`: `silver` (default), `sepia`, `cyan` (night), `amber` (day), `rose` (romance) |
| Intertitle cards | `TitleCard` | `frame="deco"` to open, `plain` to end, `ornate` for a quote; at most 18 words, nothing else on the card |
| Iris in and out | `Iris` | `open` from false to true on load, `at={["50%", "45%"]}`; swap the scene in `onSettle(false)`, then open again |
| One film grain over the page | `Grain` | `tone="mono" opacity={0.06}`; every `Film` then leaves its own grain to it |
| Projectionist controls outside the gate | `Press` | around a plain uppercase button with a 1px ink border |
| In-frame motion | `useStepped` | `const { frame } = useStepped(18)`: smoke, a hand, a train, moved in held steps |

```tsx
import { useEffect, useState } from "react";
import { Film, Grain, Iris, Press, TitleCard } from "aurora/kit";
import Body from "./Body";

// Silent film: the theatre's bill, an opening intertitle that irises in on a projected 4:3 gate, the form's layout
// in the programme under one shared film grain, and an end card. Controls are plain projectionist buttons.
const BILL = { house: "The Lantern Theatre presents", note: "a picture in one reel, with piano accompaniment" };
const OPENING = "A true account, told in pictures and a few plain words.";
const ENDING = "The End";

export default function App() {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(true), []); // the iris opens on load; instant under reduced motion
  return (
    <div className="min-h-screen bg-page font-body text-ink">
      <Grain tone="mono" opacity={0.06} />
      <header className="mx-auto grid max-w-[760px] gap-5 px-4 pt-10 text-center">
        <p className="text-xs uppercase tracking-[0.32em] text-ink-2">{BILL.house}</p>
        <Film tint="sepia">
          <Iris open={open} at={["50%", "45%"]} onSettle={(o) => { if (!o) setOpen(true); }}>
            <TitleCard frame="deco">{OPENING}</TitleCard>
          </Iris>
        </Film>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <Press>
            <button type="button" onClick={() => setOpen(false)} className="kit-focus border border-[color-mix(in_srgb,var(--ink)_55%,transparent)] px-4 py-2.5 text-xs uppercase tracking-[0.22em] text-ink">
              ▸ Run it again
            </button>
          </Press>
          <p className="italic text-ink-2">{BILL.note}</p>
        </div>
      </header>
      <main>
        <Body />
      </main>
      <footer className="mx-auto max-w-[760px] px-4 pb-14 pt-6">
        <Film>
          <TitleCard frame="plain">{ENDING}</TitleCard>
        </Film>
      </footer>
    </div>
  );
}
```

## Never

- A sepia CSS filter over a modern layout with sans-serif UI and rounded cards, with no 4:3 gate, no vignette and no black surround.
- Grain that is static, coloured RGB noise or stronger than 0.08: that reads as video static. One `Grain`, never two.
- Flicker or weave that moves smoothly at 60fps, or elements that weave separately instead of the whole gate together.
- A title card in wood-type or a brush script, with no frame, several paragraphs or a button on it.
- Scratches that are straight, full-height and still, or dust that loops in under two seconds.
- A countdown leader and projector noise on every section: once, as the opening, at most.

## Make it yours

- **The tint** follows the scene: amber for day and interiors, `cyan` for night, `rose` for romance, `silver` for documentary.
- **The frame** sets the era: `plain` for the 1910s, `deco` for the late 1920s, `ornate` for a nouveau feel.
- **The bill** names your theatre or series, and the note says how the picture is shown.
- **The opening card** is your first line, 18 words or fewer.
- **The signature moment** is an iris cut between two pictures that tell the change (before and after).

## Example

`examples/elements.md`, chapter 04 ("How the first trains changed time": a deco title card, an iris cut between two towns' clocks and a station under one Railway Time clock, an ornate closing card).

## Starter

Design item `page`, files `App.tsx` (the bill, the opening card that irises in, the shared grain and the end card), `Body.tsx` (the form's layout) and `content.ts` (its words and numbers).

- `App.tsx` anchor `const BILL = { house: "The Lantern Theatre presents", note: "a picture in one reel, with piano accompaniment" };`: the line over the screen and the note beside the button.
- `App.tsx` anchor `const OPENING = "A true account, told in pictures and a few plain words.";`: the opening intertitle, 18 words at most.
- `App.tsx` anchor `const ENDING = "The End";`: the closing card.

Each anchor is a whole line that occurs exactly once in `App.tsx`: use it as the `find` of an `editFile` edit and put your line in `replace`. `Body.tsx` and `content.ts` come from the form's skeleton; the form's `## Skeleton` section (in `start`'s result, and in the form's recipe) gives the shape to fill `content.ts` with.

The palette and fonts are on the view; change them with patch to fit the subject.
