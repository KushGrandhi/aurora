---
title: Stepped
when: stepped, limited animation at 8 to 12 frames a second with a slight jitter, a hand-made stop-motion or flipbook feel, or a process shown one discrete step at a time
tags: stepped, limited animation, stop motion, flipbook, frame by frame, choppy, jitter, hand-made, retro, pixel, cartoon, steps, ticks, discrete
pairs: look/picture-book, look/brutalist, look/seismograph, form/explainer
avoid: look/editorial-paper, look/cinematic-dark, motion/scroll-scrub
kit: useStepped, Boil, Cutout, Press, useClock, ControlBar, Scrubber
---
# Stepped

## When it fits

Motion that should feel **hand-made, discrete or mechanical**: stop-motion, a flipbook, a cartoon, pixel art, a ticking instrument, or a process the reader should see one step at a time. Also a playful kids' page where smooth tweening would feel too slick.

## How it works

**Time in frames:** time advances in held frames, not continuously: 12 a second ("on twos") for smooth stop-motion, 8 for a rough flipbook. Drive the model from the frame, never from smooth time.

**Jitter:** each frame nudges each piece slightly, as hand-made frames never line up: 0.5 to 1.5 px and about ±1°, the same for a given frame and seed, so a reload draws the same film. Never `Math.random()` in render.

**Discrete steps for a process:** each state is a named step; the reader moves with "Next step" or a timeline with marks. The change between steps is a cut or a two-to-three-frame change, not a long tween.

**Interaction stays fluid:** the character is stepped, the rules are not. Presses respond at once, any step can be interrupted, and controls never wait for an animation to finish.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| Time that ticks, with a hand jitter per piece | `useStepped` | `const { frame, jitter } = useStepped(12, { jitter: 1 })`; `const [dx, dy, rot] = jitter(i)` with one seed per piece; every `useStepped` at the same fps ticks together |
| Lines that wobble as if redrawn each frame | `Boil` | `amount={1.5}` (px), `fps={12}`; around one small drawing, never a section |
| Paper pieces re-placed by hand | `Cutout` | `jitter` (boolean) on each piece; it steps on the same clock |
| "Next step" that cuts at once | `Press` | around the step button; the step changes on the press, no tween |
| A process on a timeline with named marks | `useClock`, `Scrubber` | `useClock({ speed: 1, period: STEPS.length, playing: false })`; `<Scrubber clock={clock} marks={STEPS.map((s, i) => ({ at: i, label: s }))} />` |
| Play, pause and step a stepped process | `ControlBar` | `clock`, `onStep={() => clock.step(1)}`, `stepLabel="Next step"`; quantise `Math.floor(clock.t)` for the shown step |

Under reduced motion `useStepped` pauses (the frame holds) and its jitter is zero, `Boil` and `Cutout` hold still, and steps change by cut.

```tsx
import { useState } from "react";
import { Press, useStepped } from "aurora/kit";

// A flipbook process: the drawing's pieces are re-placed by hand on every 12 fps tick (one seed per piece, the
// same on every load), the words stay still, and "Next step" cuts to the next stage at once.
const STEPS = ["Seed", "Sprout", "Flower"];
const PIECES: Record<string, { d: string; fill: string }[]> = {
  Seed: [{ d: "M90 150 a14 10 0 1 0 28 0 a14 10 0 1 0 -28 0", fill: "var(--ink)" }],
  Sprout: [{ d: "M102 150 V100", fill: "none" }, { d: "M102 110 c-20 -10 -24 -26 -24 -26 c18 0 24 14 24 26", fill: "var(--s2)" }],
  Flower: [{ d: "M102 150 V70", fill: "none" }, { d: "M102 56 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0", fill: "var(--accent)" }],
};

export default function Flipbook() {
  const [step, setStep] = useState(0);
  const { jitter } = useStepped(12, { jitter: 1 });
  return (
    <div className="flex flex-col items-center gap-4">
      <svg viewBox="0 0 200 180" className="h-56 w-auto" role="img" aria-label={STEPS[step]} stroke="var(--ink)" strokeWidth={3} strokeLinecap="round">
        {PIECES[STEPS[step]].map((p, i) => {
          const [dx, dy, rot] = jitter(i);
          return <path key={i} d={p.d} fill={p.fill} style={{ transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`, transformBox: "fill-box", transformOrigin: "center" }} />;
        })}
      </svg>
      <p className="font-display text-2xl">{STEPS[step]}</p>
      <Press>
        <button type="button" onClick={() => setStep((step + 1) % STEPS.length)} className="kit-focus rounded-full bg-accent px-5 py-2 font-semibold text-page">Next step</button>
      </Press>
    </div>
  );
}
```

## Never

- Jitter on text the reader is reading; jitter the drawing, not the words.
- `Math.random()` per frame: `useStepped`'s jitter is seeded.
- Stepped timing on scroll-driven cinematic travel; it looks broken there, not hand-made.
- Below 6 frames a second for anything the reader has to follow.
- Let a stepped animation block input.

## Make it yours

- **The frame rate** sets the craft: 12 for smooth stop-motion, 8 for a rough flipbook, 4 for a ticking machine.
- **The jitter** fits the material: paper wobbles, clay squashes, pixels snap to the grid with no jitter at all (`jitter: 0`).
- **The steps** are your process's real stages, named by the reader's words.
- **What moves in steps** can be one layer (the character) while the background stays still.
- **The look** decides how much: a seismograph ticks, a picture book wobbles, a brutalist page snaps.

## Example

`examples/explainer.md` (a process the reader steps through with Next step and a stage switcher), `examples/elements.md` chapter 05 (`useStepped` at 8 to 24 fps, `Boil` and `Grain`).
