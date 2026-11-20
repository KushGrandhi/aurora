---
title: Explainer
when: an interactive explainer of how a process, algorithm or system works step by step, with a drawing the reader can play, pause and step through
tags: explainer, how it works, process, algorithm, interactive diagram, steps, teach, learn, protocol, concept, kids
pairs: motion/stepped, motion/draw-on, motion/continuous, look/blueprint, look/picture-book
avoid: form/monitor
kit: useClock, ControlBar, Scrubber, PhaseDial, Legend, Reveal, Press
---
# Explainer

## When it fits

The reader wants to **see how something works**: a process, an algorithm, a protocol, a cycle, a concept with moving parts. It works when the mechanism is visible, not described. If the thing is physical (an engine, a heart, a lock), prefer `form/mechanism` and build it in 3D. If it is a finding in data, prefer `form/story`.

## How it works

**Layout:** a wide drawing beside a narrow panel (`grid gap-6 md:grid-cols-[minmax(0,1fr)_320px]`). The drawing is an SVG with a `viewBox` close to the width it shows at, filled edge to edge. The panel holds, top to bottom: the current step's name and two sentences on what is true right now, a stage switcher that is also the legend, live readouts, then the controls. On a phone the panel drops under the drawing.

**The model:** one number drives everything. Keep the process as pure functions of that number in `model.ts` (where each part is at time `t`), draw it in `Drawing.tsx`, lay it out in `App.tsx`. A `useClock({ speed, period })` advances the number; `clock.t` is React state for text, `clock.ref.current` for smooth motion.

**The reader's controls:** play and pause, next step, speed (`ControlBar`), a timeline with the moments that matter marked (`Scrubber`), and clicking a stage in the legend jumps to it. Buttons are verbs ("Next step"). Arrow keys nudge.

**Telling it:** label the parts on the drawing with thin leader lines, outside anything that moves. Moving things are small dots (r 2 to 3) along a path, coloured by meaning, only while that flow happens. The current stage is in the accent; the rest muted.

**Blending:** an explainer can be the pinned visual of a story (each step sets the clock's stage), or be followed by a reference table of the parts.

## Never

- A static drawing of something that moves: the reader can't see cause and effect.
- Labels where things move, or a legend the reader has to match colours against.
- `Math.random()` during render; precompute positions.
- A physical object drawn as flat SVG rectangles (build it in 3D: `form/mechanism`).
- `now - last` straight into the model: clamp `dt` to `0..0.05` s.

## Make it yours

- **The drawing** is your process's real shape: a ring for a cycle, lanes for a protocol, a tree for a search. Don't keep the skeleton's boxes.
- **The stages** are the moments your explanation is about, named the way the reader would name them; three to six.
- **The readouts** are the two or three numbers that are true right now and matter (pressure, hops left, items sorted), not everything you can compute.
- **The speed** fits the subject: a heartbeat is fast, a season is slow.
- **The look**: a blueprint for engineering, a picture book for kids, a terminal for networks. Change it to fit.

## Example

`examples/explainer.md` (one engine cylinder as a 2D drawing with play, step, speed, a stage switcher, a current-step card and readouts).

## Skeleton

Files `Body.tsx` (the layout) and `content.ts` (`export const CONTENT`: every word and number, as sample values). CONTENT's shape:

```ts
type Content = {
  title: string;
  intro: string;
  stages: { name: string; text: string; temp: number }[]; // four, in order round one loop
  readout: { label: string; unit: string }; // what temp measures
};
```

Replace `content.ts` whole with `editFile` `{"path": "content.ts", "content": "export const CONTENT = {…};"}` matching this type; keep `Body.tsx` unless you want a different layout.
