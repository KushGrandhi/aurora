---
title: Story
when: a narrative the reader scrolls through to understand one finding, a history or how something came to be, told in beats with a pinned visual
tags: story, narrative, scrollytelling, finding, history, journey, chapters, beats, data story, timeline, why it happened
pairs: look/editorial-paper, look/cinematic-dark, motion/scroll-scrub, motion/draw-on
avoid: form/monitor
kit: useStory, useScroll, useScrollStep, span, Reveal
---
# Story

## When it fits

The reader wants to **understand** something and will read it once: a finding in data, how a thing came to be, why something happened, a history. They asked "explain", "why", "walk me through", or the data holds one striking result. If they will come back every morning, watch, slice or look things up, this is the wrong form (see `form/monitor`, `form/reference`), or a story that hands over to one at the end.

## How it works

Shape it before you build it (`references/story.md` has the long version):

1. **One sentence** the reader should believe at the end. It is usually the view's `summary`.
2. **A hook** on the first screen: the most surprising true thing, as one enormous number, the object itself or a question. Not a title card and a row of boxes.
3. **Four to seven beats**, each one idea with its own visual change (something moves, zooms, builds, splits or morphs). Each step is two or three sentences, about 50 words.
4. **One signature moment** that gets the most craft.
5. **Pacing**: big full-screen moments alternate with quiet reading.
6. **An ending** that lands the sentence, then hands over the means to explore (the table, the filters, a scene to play with).

Shapes to borrow: zoom, anatomy, journey, contrast, reveal, build.

**Layout, as a view:** `"immersive": true`; a first section with `height: "screen"` for the hook; beats that change one visual as a `layout: "story"` section whose first item is the pinned chart or design (`variant`: `behind`, `side` or `split`) and whose text items carry `story.state` or `story.focus`; beats that each need their own visual as their own sections, headlines that say the point; two or three `background` grounds (`ink` for the point, `accent` for the one loud moment); a `reel` for chapters that slide sideways.

**Layout, as one page design** (the skeleton): a hook screen, then beats that alternate text and a visual that changes per beat, then an ending. The pinned design reads `useStory()` or `useScrollStep()` for which beat is being read, and `useScroll()` with `span()` inside an animation loop for smooth travel between beats.

**The reader's controls**: the scroll. Put one interaction where curiosity peaks (a number to drag, a part to grab), not everywhere.

## Never

- Name the six questions on the page ("Why it matters", "Who").
- Type a number by hand: every number is a `{query.field|format}` placeholder or comes from a query.
- Invent drama the data doesn't have. If nothing changed, the story is about the stability.
- Let motion distort a quantity: bars grow from zero, axes don't jump without saying so.
- Give every beat the same entrance, or put text over moving parts.

## Make it yours

- **The shape** comes from the material: a history is a journey, a machine is anatomy, a surprise is a reveal. Don't default to the skeleton's order.
- **The hook** is this subject's most surprising fact, not its name.
- **The beats** are your subject's moments; delete or add until each one earns its screen. The skeleton has four.
- **The signature moment** is the one thing you want remembered. Spend your effort there and keep the rest quiet.
- **The look** (palette, type, grounds) comes from the subject's world; a story about blood and a story about rivers should not share a palette.

## Example

`examples/data-story.md` (a data story told with catalog components), `examples/cinematic.md` (a 3D scene behind the steps), `examples/blueprint.md` (a drawing that builds itself in a split story).

## Skeleton

Files `Body.tsx` (the layout) and `content.ts` (`export const CONTENT`: every word and number, as sample values). CONTENT's shape:

```ts
type Content = {
  hook: { number: string; line: string };
  beats: { title: string; text: string; value: number; label: string }[]; // value 0–1 sizes the visual
  ending: { line: string; note: string };
};
```

Replace `content.ts` whole with `editFile` `{"path": "content.ts", "content": "export const CONTENT = {…};"}` matching this type; keep `Body.tsx` unless you want a different layout.
