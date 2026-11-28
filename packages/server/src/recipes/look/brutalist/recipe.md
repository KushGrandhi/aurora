---
title: Brutalist
when: a loud brutalist look, acid yellow on black, huge condensed caps and thick blocky borders, for bold statements, energy, sport, music, protest and cycles you drag
tags: brutalist, bold, loud, raw, acid, neon yellow, black, condensed, poster, sport, music, protest, energy, punk, heavy borders, statement
pairs: form/ranking, form/landing, form/explainer, motion/stepped, motion/fluid
avoid: motion/draw-on
kit: useStepped, Press, Draggable, useFluid, Counter
---
# Brutalist

## When it fits

A subject with **force and attitude**: energy, sport, music, a protest, a bold product, a cycle the reader drags around. The mood is "loud, kinetic, proud". The genre is the gig poster and the raw web: huge type, blocks, no polish for its own sake.

## How it works

**Palette:** black, white ink, one acid accent.

```json
"palette": { "page": "#0b0b0b", "ink": "#f2f2f2", "accent": "#e6ff2b" }
```

**Fonts:** a condensed poster face in caps, a mono for body: `"fonts": { "display": "Anton", "body": "Chivo Mono" }`. Alternatives: Bebas Neue, Big Shoulders Display over Space Mono.

**Layout:**
- Flat black. Structure from thick borders (`border-[3px]` to `border-b-[10px]` in the accent); no radius, no shadow, no blur.
- A headline in uppercase condensed caps, enormous (`text-[clamp(56px,11vw,168px)] leading-[0.82]`), one word in the accent.
- Segmented controls as abutting bordered blocks (`-ml-[3px]` to share borders); the chosen one inverts (accent fill, `text-page`).
- Readouts as giant numbers in the accent, with a small uppercase mono line above.

**Motion character:** hard and immediate, in stepped time. Decoration jumps on an 8 fps clock instead of gliding; presses respond at once; a dragged handle follows the pointer exactly and can be thrown. Short, decisive springs, never floaty eases. Under reduced motion the stepped clock stops and the ticker holds still.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| Decoration that jumps in hard steps | `useStepped` | `const { frame } = useStepped(8)`: the ticker moves `(frame % 20) * 2.5%` per tick; paused under reduced motion. Never on text being read |
| Blocks that give the instant they are hit | `Press` | `scale={0.95}` around every block button |
| A big handle the reader drags or throws | `Draggable` | `axis="x"`, `snaps={[0, 120, 240]}`, `bounds={[0, 240]}`, `onSettle={(x) => setLevel(x / 120)}`; give the same choice blocks too, for keyboards |
| Selection that snaps, not fades | `useFluid` | `transition={spring("snappy")}` on any `motion` element; instant under reduced motion |
| Giant numbers that roll | `Counter` | `value`, `format`; inside `font-display text-[clamp(64px,12vw,180px)] text-accent` |

The shell is not a starter: write it as your `App.tsx` and put the form's layout in `Body.tsx`.

```tsx
import { useState } from "react";
import { Press, useStepped } from "aurora/kit";
import Body from "./Body";

// Brutalist: a ticker band that jumps in hard 8 fps steps, an enormous condensed headline with one word in the
// accent, abutting block buttons that invert when chosen, then the form's layout. No radius, no shadow, no blur.
const TICKER = "LOUD // LIVE // NOW // ";
const HEADLINE = { lead: "Turn it", shout: "up" };
const MODES = ["Day", "Night", "All"];

/** Two copies side by side: shifting by 2.5% a tick, 20 ticks move exactly one copy, so the loop is seamless. */
function Ticker() {
  const { frame } = useStepped(8);
  const copy = TICKER.repeat(8);
  return (
    <div aria-hidden className="overflow-hidden whitespace-nowrap bg-accent py-2 font-display text-2xl uppercase text-page">
      <div className="w-max" style={{ transform: `translateX(-${(frame % 20) * 2.5}%)` }}>{copy}{copy}</div>
    </div>
  );
}

export default function App() {
  const [mode, setMode] = useState(MODES[0]);
  return (
    <div className="min-h-screen bg-page font-body text-ink">
      <Ticker />
      <header className="mx-auto flex max-w-[1300px] flex-wrap items-end justify-between gap-6 border-b-[10px] border-accent px-5 pb-4 pt-8 md:px-10">
        <h1 className="font-display text-[clamp(56px,11vw,168px)] uppercase leading-[0.82]">
          {HEADLINE.lead} <span className="text-accent">{HEADLINE.shout}</span>
        </h1>
        <div className="flex" role="group" aria-label="Mode">
          {MODES.map((m) => (
            <Press key={m} scale={0.95}>
              <button type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
                className={`-ml-[3px] border-[3px] border-accent px-6 py-3 font-display text-3xl uppercase ${mode === m ? "bg-accent text-page" : "text-accent"}`}>
                {m}
              </button>
            </Press>
          ))}
        </div>
      </header>
      <main><Body /></main>
    </div>
  );
}
```

## Never

- Rounded corners, gradients, soft shadows, glass.
- More than one accent.
- Small, polite type for the main message.
- Slow, floaty easing, or a ticker that glides smoothly instead of jumping.
- Text over the accent without inverting it (use `text-page`, never `text-white`).
- Stepped jitter on words the reader is reading: step the decoration, set the words.

## Make it yours

- **The accent** can be hot pink, safety orange or electric blue; pick what the subject shouts.
- **The ground** can flip to the accent with black type for one section.
- **The headline** is a statement, not a topic.
- **The control** is the subject's own: a dial for a day, a fader for sound, a lever for force.
- **The ticker** says the subject's chant, and the frame rate sets the volume: 8 is raw, 4 is a slow pulse.

## Example

`examples/dial.md` (a 24-hour power dial: acid yellow on black, Anton over Chivo Mono, blocky borders, a hand you drag).
