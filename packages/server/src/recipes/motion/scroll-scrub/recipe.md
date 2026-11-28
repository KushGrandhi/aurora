---
title: Scroll scrub
when: motion driven by the reader's scroll, a pinned scene or chart that moves, zooms and morphs between story steps like a film scrubbed by scrolling
tags: scroll, scrollytelling, scrub, parallax, pinned, sticky, camera move, zoom, morph, keyframes, story steps, gsap timeline, cinematic
pairs: form/story, form/mechanism, look/cinematic-dark, look/editorial-paper, look/blueprint
avoid: form/monitor, form/reference
kit: useScroll, span, useScrub, useScrollStep, useStory, Stage, Scene, Panel, Paint
---
# Scroll scrub

## When it fits

A **story** where the reader's scroll is the timeline: a camera flies in as they read, a chart morphs into the next, the moon slides into line, a map zooms from the world to a street. The visual is pinned (a `story` section, or a sticky stage in a page) and moves continuously between steps, so scrolling back reverses it exactly.

## How it works

**The value:** the kit gives a live, eased scroll value. Read it inside `useFrame` or an animation loop, never as React state. `progress` is 0..1 through the page; in a story, `position` is where the reader is between steps (1.37 = 37% from step 1 to step 2), with `index` and `count`.

**Keyframes:** keep the moments in `model.ts` as a list (camera position, target, which part is lit, the chart's state per step), and blend between neighbours with `span`, which gives 0..1 from step `a` to step `b`, clamped.

**Easing:** the scroll value is already eased. Keep travel long and calm (heavy and cinematic) or short and exact (precise), matching the look.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| The live scroll value | `useScroll` | `const s = useScroll()`; read `s.position` (story) or `s.progress` (page) in `useFrame`; `useScroll({ motion: "always" })` only when the motion is the point |
| Blending between two steps | `span` | `span(s.position, 1, 2)`: 0 at step 1, 1 at step 2, clamped |
| Many properties on one timeline | `useScrub` | `useScrub(tl)` for the whole story, `useScrub(tl, (s) => span(s.position, 2, 3))` between two steps; `tl` a paused `gsap.timeline({ paused: true })` |
| Words that change per step | `useScrollStep` | React state, changes only when the step does |
| The step's own data | `useStory` | `(useStory()?.state as { phase: number })?.phase`, from the story step's `story.state` |
| The pinned stage and its words | `Stage`, `Scene`, `Panel` | `<Stage scene={<Scene autoRotate={false}>…</Scene>}>` with `<Panel at="top-right">`; the kit keeps both clear of the steps' side. Move the scene's objects: the `Scene` keeps drag-to-turn on its camera |

Under reduced motion `useScroll` snaps to steps, so the visual shows each step's state without travel; the words still change with the step.

```tsx
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3, type Mesh } from "three";
import { Paint, Panel, Scene, Stage, span, useScroll, useScrollStep } from "aurora/kit";

// Pinned behind a story's steps: the planet moves and grows with the live scroll value (read every frame in
// useFrame, blended between keyframes with span), and the panel's words follow the step as React state.
const KEYS = [{ at: new Vector3(4, 1, -6), scale: 0.6 }, { at: new Vector3(1.5, 0.5, -2), scale: 1.2 }, { at: new Vector3(0, 0, 1), scale: 2 }];
const WORDS = ["The whole system", "Closer to the planet", "Its rings, edge on"];

function Planet() {
  const s = useScroll();
  const body = useRef<Mesh>(null);
  useFrame(() => {
    const i = Math.min(KEYS.length - 2, Math.max(0, Math.floor(s.position)));
    const k = span(s.position, i, i + 1);
    body.current?.position.lerpVectors(KEYS[i].at, KEYS[i + 1].at, k);
    body.current?.scale.setScalar(KEYS[i].scale + (KEYS[i + 1].scale - KEYS[i].scale) * k);
  });
  return <mesh ref={body}><sphereGeometry args={[1, 64, 64]} /><Paint color="--accent" /></mesh>;
}

export default function App() {
  const step = Math.min(useScrollStep(), WORDS.length - 1);
  return (
    <Stage scene={<Scene camera={[0, 2, 14]} autoRotate={false}><Planet /></Scene>}>
      <Panel at="top-right">
        <div className="text-sm text-muted">Step {step + 1} of {WORDS.length}</div>
        <div className="font-display text-3xl tracking-tight">{WORDS[step]}</div>
      </Panel>
    </Stage>
  );
}
```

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
