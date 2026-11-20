---
title: Scroll scrub
when: motion driven by the reader's scroll, a pinned scene or chart that moves, zooms and morphs between story steps like a film scrubbed by scrolling
tags: scroll, scrollytelling, scrub, parallax, pinned, sticky, camera move, zoom, morph, keyframes, story steps, gsap timeline, cinematic
pairs: form/story, form/mechanism, look/cinematic-dark, look/editorial-paper, look/blueprint
avoid: form/monitor, form/reference
kit: useScroll, span, useScrub, useScrollStep, useStory, Stage, Scene
---
# Scroll scrub

## When it fits

A **story** where the reader's scroll is the timeline: a camera flies in as they read, a chart morphs into the next, the moon slides into line, a map zooms from the world to a street. The visual is pinned (a `story` section, or a sticky stage in a page) and moves continuously between steps, so scrolling back reverses it exactly.

## How it works

**The value:** `const s = useScroll()` is a live, eased scroll value. Read it **inside `useFrame` or an animation loop**, never as React state. `s.progress` is 0..1 through the page; in a story, `s.position` is where the reader is between steps (1.37 = 37% from step 1 to step 2), with `s.index` and `s.count`.

**Keyframes:** keep the moments in `model.ts` as a list (camera position, target, which part is lit, the chart's state per step). Blend between them with `span(s.position, a, b)`, which gives 0..1 from step `a` to step `b`, clamped:

```tsx
useFrame(() => cam.position.lerpVectors(KEYS[1].cam, KEYS[2].cam, span(s.position, 1, 2)));
```

**Timelines:** for many properties, build a paused GSAP timeline and hand it to `useScrub(tl)` (the whole story) or `useScrub(tl, (s) => span(s.position, 2, 3))` (between two steps).

**Text and labels** that change per step use `useScrollStep()` (React state) or `useStory()` (the step's `story.state`), not the live value.

**Easing:** the scroll value is already eased. Keep travel long and calm (heavy and cinematic) or short and exact (precise), matching the look.

**Reduced motion:** `useScroll` snaps to steps under reduced motion, so the visual shows each step's state without travel. Use `useScroll({ motion: "always" })` only when the motion is the point.

## Never

- Read the scroll value as React state to move things (it re-renders every frame and stutters).
- Hijack the scroll (no scroll-jacking, no snapping the page).
- Move things over the step text; the kit keeps panels clear of the steps' side, keep your own visuals clear too.
- Let motion distort a quantity (bars grow from zero; axes don't jump without saying so).
- Loop full-screen motion while the reader is reading.

## Make it yours

- **The keyframes** are your story's beats; each should change one thing the reader can name.
- **The camera path** serves the signature moment: a fly-in for scale, an orbit for anatomy, a pull-back for a reveal.
- **The pacing**: give the signature moment more scroll distance (more steps, or a wider `span`).
- **The direction**: some stories zoom in, some pull out; pick what your material wants.
- **The look** sets the speed: long and soft on a cinematic stage, short and exact on a blueprint.

## Example

`examples/cinematic.md` (a solar eclipse: keyframes in `model.ts`, interpolated with `span` inside `useFrame`), `examples/blueprint.md` (strokes revealed between story positions).
