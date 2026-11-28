---
title: Fluid
when: physical, Apple-like fluid motion on springs, interruptible, responsive to touch, things the reader can throw, drag, press, open and close
tags: fluid, springs, physical, natural, apple, ios, smooth, interruptible, gesture, drag, throw, swipe, press, touch, sheet, momentum, polished
pairs: look/sage-inspector, look/picture-book, look/swiss-poster, form/what-if, form/inspector, form/landing
kit: SPRINGS, project, rubberband, relativeVelocity, nearest, Draggable, Press, Materialize, Pane, useFluid, Reveal, Stagger, Grab, Sheet
---
# Fluid

## When it fits

Anything the reader **touches**: a calculator, an inspector, a sheet that opens, a card they throw, a control they drag, a landing page that should feel finished. It is the default motion for any look, because its rules sit under every other motion: a stepped or drawn look changes the character, never the rules (respond on press, interruptible, reduced motion respected).

## How it works

Eight rules, after Apple's fluid interface talk. The Compose table below names the kit part that already does each one.

1. **Respond on press.** Feedback starts the instant the pointer goes down, not on release.
2. **Every animation can be interrupted.** A new gesture starts from the live on-screen value, never from the end of the last animation. `motion` springs do this when you animate the same value again; never chain fixed-duration tweens.
3. **Springs set by bounce and duration**, not stiffness guessing or fixed curves:
   - default `{ type: "spring", bounce: 0, duration: 0.4 }` for most changes;
   - momentum `{ type: "spring", bounce: 0.2, duration: 0.4 }` only for things the reader threw;
   - snappy (bounce 0, 0.25 s) for presses and small toggles, gentle (bounce 0, 0.6 s) for large surfaces.

   Bounce means "this was thrown"; a thing nobody threw doesn't bounce.
4. **Velocity handoff, projection and rubber band.**
   - When a drag ends, the release velocity carries into the settle spring: `relativeVelocity(v, current, target)` is `v / (target - current)`.
   - The landing point is projected from the momentum: `project(v)` is `(v / 1000) * d / (1 - d)` with `d = 0.998` (v in px/s); `nearest(snaps, current + project(v))` picks the snap.
   - Past an edge, travel is damped: `rubberband(o, dim)` is `(o * dim * c) / (dim + c * |o|)` with `c = 0.55`.
5. **Enter and exit along the same path.** What came in from below leaves downward; what grew in shrinks out.
6. **Materials show hierarchy.** Frosted layers sit above content in levels: thin for small floating controls, regular for panels, thick for sheets over busy content. One or two levels on a page, not glass everywhere.
7. **Display type is tracked tight.** Headlines at display size take `tracking-[-0.02em]`; body text keeps normal tracking; small labels may open up slightly.
8. **Reduced motion and reduced transparency are respected.** Under `prefers-reduced-motion: reduce` everything settles at once (opacity only, no travel); under `prefers-reduced-transparency`, frosted layers turn solid.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| 1. Respond on press | `Press` | wraps any button or tappable card; `scale={0.97}` (default) on `SPRINGS.snappy` |
| 3. The four springs, instant under reduced motion | `useFluid`, `SPRINGS` | `const { spring, reduced } = useFluid()`; `transition={spring("snappy")}`; `SPRINGS.default`, `.momentum`, `.snappy`, `.gentle` |
| 4. Throw, project, snap, rubber-band, catch mid-flight | `Draggable` | `axis="x"`, `snaps={[0, 200, 400]}`, `bounds={[0, 400]}`, `onSettle={(x) => …}` |
| 4. The same maths for your own gestures | `project`, `nearest`, `rubberband`, `relativeVelocity` | `nearest(snaps, x + project(v))`; `rubberband(over, width)`; `relativeVelocity(v, x, target)` |
| 4. A thrown crank keeps turning time | `Grab` | `<Grab clock={clock} momentum>` in a 3D scene |
| 5. In and out along one path | `Materialize` | `show={open}`: fade, grow from 0.96 and an 8px blur clearing, reversed on the way out |
| 5. A sheet that leaves the way it came | `Sheet` | `open`, `onClose`, `detents={[0.5, 0.92]}`; flick to a detent, throw down to close |
| 6. Frosted layers in levels | `Pane` | `level="thin"`, `"regular"` or `"thick"`; solid under reduced transparency |
| Entrances on a spring | `Reveal`, `Stagger` | `<Reveal spring>` once per section; `<Stagger spring="gentle">` once, for the opening |

Under reduced motion `Draggable`, `Press`, `Materialize`, `Sheet` and `<Reveal spring>` settle at once, and `useFluid().spring()` returns `{ duration: 0 }` for your own `motion` elements.

```tsx
import { useState } from "react";
import { motion } from "motion/react";
import { Draggable, Materialize, Pane, Press, Stagger, useFluid } from "aurora/kit";

// Fluid in one card: an opening that staggers in on a spring, a chip you throw between three stops (it projects
// its momentum, snaps, rubber-bands at the ends and can be caught mid-flight), a press that gives at once, and a
// detail that materializes and leaves along the same path. Everything settles at once under reduced motion.
const STOPS = [0, 120, 240];
const LABELS = ["Low", "Medium", "High"];

export default function Control() {
  const [level, setLevel] = useState(0);
  const [open, setOpen] = useState(false);
  const { spring } = useFluid();
  return (
    <Pane level="regular" className="grid max-w-sm gap-4 rounded-3xl p-5">
      <Stagger spring="gentle">
        <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">Intensity</h2>
        <div className="relative h-12 w-[288px] rounded-full bg-surface">
          <Draggable axis="x" snaps={STOPS} bounds={[0, 240]} onSettle={(x) => setLevel(STOPS.indexOf(x))}>
            <div className="h-12 w-12 rounded-full bg-accent shadow-card" aria-hidden />
          </Draggable>
        </div>
      </Stagger>
      <motion.p key={level} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={spring("snappy")} className="text-ink-2">
        {LABELS[level]}
      </motion.p>
      <Press>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="kit-focus rounded-full bg-accent px-4 py-2 font-semibold text-page">Details</button>
      </Press>
      <Materialize show={open}><p className="text-sm text-ink-2">Throw the dot: it lands on the stop its speed carries it to.</p></Materialize>
    </Pane>
  );
}
```

A `Draggable` has no keyboard path of its own: give the same choice as buttons or a `Segmented` beside it.

## Never

- Fixed-duration tweens on things the reader moves; a drag that ends must keep its velocity.
- Animations that must finish before the next input is accepted.
- Bounce on things nobody threw, or on text.
- Feedback that waits for the release.
- An exit that takes a different path from its entrance.
- Motion that ignores reduced motion, or glass that ignores reduced transparency.

## Make it yours

- **What can be thrown** is the subject's own: a card to dismiss, a dial to spin, a sheet to pull up, a timeline to fling.
- **The snaps** are meaningful places (chapters, options, hours), not arbitrary pixels.
- **The springs**: lean on `gentle` for a calm, premium subject and `snappy` for a quick tool; keep `momentum` for throws.
- **The materials**: decide which one or two things float above the page in your design, and leave the rest on it.
- **The character** can be changed by the look (stepped frames, a flicker) without dropping these rules.

## Example

`examples/inspector.md` (a calm tool whose panels and picks respond at once), `examples/mechanism.md` (a crank you grab and turn), `examples/elements.md` chapter 01 (Fluid parts: sheet, segmented control, toggles, a thrown chip).

Adapted from emilkowalski/skills (apple-design), MIT licence, and Apple's WWDC 2018 talk "Designing Fluid Interfaces".
