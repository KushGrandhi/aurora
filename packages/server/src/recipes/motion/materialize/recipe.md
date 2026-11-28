---
title: Materialize
when: content that materializes and morphs in place, a detail panel, sheet, card or chart appearing with a fade, slight grow and blur clearing, and one shape morphing into another
tags: materialize, morph, appear, transition, detail panel, sheet, modal, popover, expand, shared element, layout animation, reveal, blur, crossfade
pairs: form/reference, form/inspector, form/landing, look/field-guide, look/sage-inspector
avoid: motion/stepped
kit: Materialize, Pane, useFluid, Press, Sheet, Reveal, Stagger
---
# Materialize

## When it fits

Content that **comes and goes in place**: a detail panel when a specimen is picked, a sheet that opens, an FAQ answer, a popover, a chart that turns into the next chart, a card that expands into its page. The reader should see where the new thing came from and where it goes.

## How it works

**Appear and leave on the same path:** the new thing fades in, grows slightly and clears an 8px blur, and reverses exactly on the way out. Toggling mid-way turns it around from where it is.

**Morph:** when one thing becomes another (a card into a detail, a bar chart into a line), give both the same `layoutId` and render only one of them at a time, so it moves and resizes from one to the other instead of crossfading in place. Shared layout reads as one object changing, which is easier to follow than two.

**Lists:** when items are added, removed or re-sorted, `layout` on each item moves it to its new place on a spring; new items materialize, removed ones leave the way they came.

**Hierarchy:** something that materializes above the page (a sheet, a popover) sits on a frosted layer; a detail that belongs to the page stays on the page.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| In and out along one path, interruptible | `Materialize` | `show={open}` around the detail; fade, scale 0.96 to 1, `blur(8px)` to 0, on the default spring |
| One thing travelling instead of two blinking | `useFluid` | `<motion.div layoutId="pick" transition={spring()} />`, rendered in one place at a time (a card into its detail, a marker between picks); `spring()` is bounce 0, 0.4 s |
| A floating detail sits on material | `Pane` | `level="thin"` for a popover, `"thick"` for a panel over busy content |
| The card that opens it gives on press | `Press` | `scale={0.98}` around the card's button |
| A detail too big for a popover | `Sheet` | `open`, `onClose`, `detents={[0.5, 0.92]}`; it leaves downward, the way it came |
| Entrances on first view | `Reveal`, `Stagger` | `<Reveal spring>` once per section; `<Stagger spring="gentle">` for the opening only |

Under reduced motion `Materialize` uses opacity only (no grow, blur or travel), `spring()` returns `{ duration: 0 }` so morphs jump, and `Sheet` opens in place.

```tsx
import { useRef, useState } from "react";
import { motion } from "motion/react";
import { Materialize, Pane, Press, useFluid } from "aurora/kit";

// A grid of cards that stays still. Picking one moves a single marker to it (one shared layoutId, so it travels
// instead of blinking), and the detail materializes on a frosted pane below; closing reverses the same path.
const ITEMS = [{ id: "a", name: "Assam", note: "Malty, strong, from the Brahmaputra valley." }, { id: "d", name: "Darjeeling", note: "Light, floral, grown at altitude." }];

export default function Picks() {
  const [picked, setPicked] = useState<string | null>(null);
  const { spring } = useFluid();
  const item = ITEMS.find((i) => i.id === picked);
  const shown = useRef(item); // the detail keeps its words while it leaves
  if (item) shown.current = item;
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {ITEMS.map((i) => (
          <Press key={i.id} block scale={0.98}>
            <button type="button" onClick={() => setPicked(picked === i.id ? null : i.id)} aria-expanded={picked === i.id}
              className="kit-focus relative w-full rounded-2xl bg-surface p-4 text-left font-display text-xl">
              {i.name}
              {picked === i.id && <motion.span layoutId="pick" transition={spring()} className="absolute inset-x-4 bottom-2 h-0.5 bg-accent" />}
            </button>
          </Press>
        ))}
      </div>
      <Materialize show={!!item}>
        <Pane level="thick" className="rounded-2xl p-5">
          <h3 className="font-display text-2xl">{shown.current?.name}</h3>
          <p className="mt-2 text-ink-2">{shown.current?.note}</p>
        </Pane>
      </Materialize>
    </div>
  );
}
```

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
