---
title: Stepped
when: stepped, limited animation at 8 to 12 frames a second with a slight jitter, a hand-made stop-motion or flipbook feel, or a process shown one discrete step at a time
tags: stepped, limited animation, stop motion, flipbook, frame by frame, choppy, jitter, hand-made, retro, pixel, cartoon, steps, ticks, discrete
pairs: look/picture-book, look/brutalist, look/seismograph, form/explainer
avoid: look/editorial-paper, look/cinematic-dark, motion/scroll-scrub
kit: useClock, ControlBar, Scrubber, Press
---
# Stepped

## When it fits

Motion that should feel **hand-made, discrete or mechanical**: stop-motion, a flipbook, a cartoon, pixel art, a ticking instrument, or a process the reader should see one step at a time. Also a playful kids' page where smooth tweening would feel too slick.

## How it works

**The clock:** time advances in frames, not continuously. Hold a frame for 1/12 s (or 1/8 s for a rougher feel) and only redraw on frame change:

```tsx
const FPS = 12;
const frame = Math.floor(t * FPS);          // t in seconds, from useClock or rAF
const shown = frame / FPS;                  // drive the model from this, not from t
```

With `useClock({ speed: 1 })`, read `clock.ref.current` in your loop and quantise it as above; `clock.t` already updates in steps for text.

**Jitter:** each frame nudges the drawing slightly, as hand-made frames never line up. Precompute a fixed table of tiny offsets (0.5 to 1.5 px, ±1° rotation) indexed by `frame % table.length`; never `Math.random()` in render.

```tsx
const JITTER = [[0.6, -0.4, 0.4], [-0.8, 0.3, -0.6], [0.3, 0.9, 0.2], [-0.4, -0.7, -0.3]];
const [dx, dy, rot] = JITTER[frame % JITTER.length];
```

**Discrete steps for a process:** each state is a named step; the reader moves with "Next step" (a `ControlBar` with `onStep`) or a `Scrubber` with marks; the transition between steps is a quick cut or a two-to-three-frame change, not a long tween.

**Interaction stays fluid:** the character is stepped, the rules are not. Presses respond at once (`Press`), any step can be interrupted, and controls never wait for an animation to finish.

**Reduced motion:** jitter stops and the drawing holds still; steps change by cut.

## Never

- Jitter on text the reader is reading; jitter the drawing, not the words.
- `Math.random()` per frame (precompute the table).
- Stepped timing on scroll-driven cinematic travel; it looks broken there, not hand-made.
- Below 6 frames a second for anything the reader has to follow.
- Let a stepped animation block input.

## Make it yours

- **The frame rate** sets the craft: 12 for smooth stop-motion, 8 for a rough flipbook, 4 for a ticking machine.
- **The jitter** fits the material: paper wobbles, clay squashes, pixels snap to the grid with no jitter at all.
- **The steps** are your process's real stages, named by the reader's words.
- **What moves in steps** can be one layer (the character) while the background stays still.
- **The look** decides how much: a seismograph ticks, a picture book wobbles, a brutalist page snaps.

## Example

`examples/explainer.md` (a process the reader steps through with Next step and a stage switcher).
