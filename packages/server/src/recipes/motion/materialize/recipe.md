---
title: Materialize
when: content that materializes and morphs in place, a detail panel, sheet, card or chart appearing with a fade, slight grow and blur clearing, and one shape morphing into another
tags: materialize, morph, appear, transition, detail panel, sheet, modal, popover, expand, shared element, layout animation, reveal, blur, crossfade
pairs: form/reference, form/inspector, form/landing, look/field-guide, look/sage-inspector
avoid: motion/stepped
kit: Materialize, Pane, useFluid, Reveal, Stagger
---
# Materialize

## When it fits

Content that **comes and goes in place**: a detail panel when a specimen is picked, a sheet that opens, an FAQ answer, a popover, a chart that turns into the next chart, a card that expands into its page. The reader should see where the new thing came from and where it goes.

## How it works

**Appear and leave on the same path:** `<Materialize show={open}>…</Materialize>` fades in, grows slightly and clears an 8px blur, and reverses exactly on the way out. It is interruptible: toggling mid-way turns it around from where it is.

**Morph:** when one thing becomes another (a card into a detail, a bar chart into a line), give both the same `layoutId` with `motion`, so it moves and resizes from one to the other instead of crossfading in place:

```tsx
<motion.div layoutId={`card-${id}`} transition={spring()} />
```

with `const { spring } = useFluid()` (the default spring: bounce 0, about 0.4 s). Shared layout reads as one object changing, which is easier to follow than two.

**Lists:** when items are added, removed or re-sorted, `layout` on each item moves it to its new place on a spring; new items materialize, removed ones leave the way they came.

**Hierarchy:** something that materializes above the page (a sheet, a popover) sits on a `Pane` (`thin` for small, `thick` for a sheet over busy content); a detail that belongs to the page stays on the page.

**Entrances on first view:** `<Reveal spring>` once per section, or `<Stagger spring="gentle">` for the opening; not for every element.

**Reduced motion:** opacity only, no grow, blur or travel (the kit parts do this already).

## Never

- An exit that differs from the entrance.
- A crossfade where a morph would show continuity.
- Materialize on every filter change of a grid (the grid stays still; only the detail changes).
- Blur on text that stays on screen.
- Animations that block the next click.

## Make it yours

- **What materializes** is what your reader asks for: the picked item, the answer, the next chart.
- **Where it comes from**: the thing they clicked, so the eye follows it.
- **The morph pairs** are your subject's: a thumbnail into a plate, a dot into a card, a total into its breakdown.
- **The material**: decide whether it floats (a `Pane`) or belongs to the page.
- **The spring**: `gentle` for a calm look, `snappy` for a quick tool.

## Example

`examples/fieldguide.md` (a picked specimen's detail beside the grid), `examples/landing.md` (an FAQ that opens and closes).
