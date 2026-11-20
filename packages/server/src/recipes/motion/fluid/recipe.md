---
title: Fluid
when: physical, Apple-like fluid motion on springs, interruptible, responsive to touch, things the reader can throw, drag, press, open and close
tags: fluid, springs, physical, natural, apple, ios, smooth, interruptible, gesture, drag, throw, swipe, press, touch, sheet, momentum, polished
pairs: look/sage-inspector, look/picture-book, look/swiss-poster, form/what-if, form/inspector, form/landing
kit: SPRINGS, project, rubberband, relativeVelocity, nearest, Draggable, Press, Materialize, Pane, useFluid, Reveal, Stagger, Grab
---
# Fluid

## When it fits

Anything the reader **touches**: a calculator, an inspector, a sheet that opens, a card they throw, a control they drag, a landing page that should feel finished. It is the default motion for any look, because its rules sit under every other motion: a stepped or drawn look changes the character, never the rules (respond on press, interruptible, reduced motion respected).

## How it works

Eight rules, after Apple's fluid interface talk, each with the kit part that already does it.

1. **Respond on press.** Feedback starts the instant the finger or pointer goes down, not on release. Wrap buttons and tappable cards in `<Press>` (scale 0.97 on a snappy spring).

2. **Every animation can be interrupted.** A new gesture or state starts from the live on-screen value, never from the end of the last animation. `motion` springs do this when you animate the same value again; never chain fixed-duration tweens.

3. **Springs set by bounce and duration**, not stiffness guessing or fixed curves:
   - default spring `{ type: "spring", bounce: 0, duration: 0.4 }` for most changes;
   - momentum spring `{ type: "spring", bounce: 0.2, duration: 0.4 }` only for things the reader threw;
   - `snappy` (bounce 0, 0.25 s) for presses and small toggles, `gentle` (bounce 0, 0.6 s) for large surfaces.

   They are `SPRINGS.default`, `SPRINGS.momentum`, `SPRINGS.snappy`, `SPRINGS.gentle`. In your own `motion` elements use `const { spring } = useFluid()` and `transition={spring("snappy")}`; under reduced motion it becomes instant. Bounce means "this was thrown"; a thing nobody threw doesn't bounce.

4. **Velocity handoff, projection and rubber band.** When a drag ends, the release velocity carries into the settle spring (`relativeVelocity(v, current, target)` is `v / (target - current)`). The landing point is projected from the momentum: `project(v)` is `(v / 1000) * d / (1 - d)` with `d = 0.998` (v in px/s), then `nearest(snaps, current + project(v))` picks the snap. Past an edge, travel is damped: `rubberband(o, dim)` is `(o * dim * c) / (dim + c * |o|)` with `c = 0.55`. `<Draggable snaps={[0, 200, 400]} bounds={[0, 400]} onSettle={…}>` does all of it, and catches mid-flight when pressed again. `<Grab momentum>` lets a thrown crank keep turning time briefly.

5. **Enter and exit along the same path.** What came in from below leaves downward; what grew in shrinks out. `<Materialize show={open}>` fades, grows slightly and clears an 8px blur in, and reverses the same path out.

6. **Materials show hierarchy.** Frosted layers sit above content in levels: `<Pane level="thin">` for small floating controls, `regular` for panels, `thick` for sheets over busy content. One or two levels on a page, not glass everywhere. Content stays on the page.

7. **Display type is tracked tight.** Headlines at display size take `tracking-[-0.02em]`; body text keeps normal tracking; small labels may open up slightly. Size-specific tracking is what makes large type look set, not typed.

8. **Reduced motion and reduced transparency are respected.** Under `prefers-reduced-motion: reduce`, `Draggable`, `Press`, `Materialize` and `<Reveal spring>` settle at once (opacity only, no travel). Under `prefers-reduced-transparency`, `Pane` turns solid. Your own animation checks `useFluid().reduced`.

**Entrances:** `<Reveal spring>` or `<Stagger spring="gentle">` enter on a spring instead of the usual tween; use a stagger once, for the opening.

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

`examples/inspector.md` (a calm tool whose panels and picks respond at once), `examples/mechanism.md` (a crank you grab and turn).

Adapted from emilkowalski/skills (apple-design), MIT licence, and Apple's WWDC 2018 talk "Designing Fluid Interfaces".
