---
title: Cinematic dark
when: a dark cinematic film look, near-black stage with a warm light and a 3D scene, huge type and slow camera moves, for space, astronomy, products, launches and dramatic stories
tags: cinematic, dark, film, movie, space, astronomy, night, dramatic, 3d scene, product film, launch, epic, moody, premium, trailer
pairs: form/story, form/mechanism, form/landing, motion/scroll-scrub, motion/continuous
avoid: form/monitor
kit: Film, Grain, Stage, Scene, Panel, Stat, Glow, Metal, Glass, useScroll, useScrollStep, span
---
# Cinematic dark

## When it fits

A subject where **light, scale and motion are the explanation**: an eclipse, a planet, a rocket, a product reveal, a dramatic history. The mood is "hushed, vast, expensive". The genre is the product film and the planetarium show.

## How it works

**Palette:** near-black with a blue cast, warm off-white ink, one warm light as the accent (the sun, the flame, the product's glow), a cool blue and a grey for series.

```json
"palette": { "page": "#05060a", "ink": "#ece8df", "accent": "#ffb547", "series": ["#ffb547", "#4f8ff7", "#8b8f99"] }
```

**Fonts:** a tight geometric grotesk for display, a neutral sans for body: `"fonts": { "display": "Space Grotesk", "body": "Inter" }`. Alternatives: Syne, Sora, Bebas Neue for louder titles.

**Layout:**
- Darkness. Depth comes from the scene's own light and the `Stage`'s soft radial backdrop, never from glow blobs.
- The stage full screen, panels floating on it, at most three. Panels are plain type on the stage with a halo, not boxes.
- One enormous line or number per screen (`text-[clamp(3rem,9vw,9rem)] leading-[0.9] tracking-[-0.02em]`), then quiet body text in `text-ink-2`; step readouts small and muted.
- A cold open on film, and a full-screen number to end.

**Motion character:** heavy and slow, like a camera on a crane. The scene moves with the scroll, keyframes blended with `span`, long travel, orbits and fly-ins, no bounce. One fine film grain over everything. Under reduced motion the scroll value snaps to steps and the grain and film hold one still frame.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| The cold open, projected | `Film` | `aspect="full" tint="amber" weave={0} flicker={0.25}`: vignette and a faint flicker, no gate weave; around the title only, never the 3D stage |
| Fine film stock over the whole page | `Grain` | `tone="cool" opacity={0.04}`; the `Film` then leaves its own grain to it |
| The full-screen stage | `Stage`, `Scene` | `scene={<Scene camera={[0, 1.5, 9]} autoRotate={false}>…</Scene>}`; the camera is yours to move |
| What emits light, and what it lights | `Glow`, `Metal`, `Glass` | `<Glow color="--accent" intensity={1} />` for the sun or flame, `<Metal tone="dark" />` for bodies, `<Glass opacity={0.12} />` for atmospheres |
| Motion tied to the scroll | `useScroll`, `span` | `const s = useScroll()` read inside `useFrame`: `x = from + (to - from) * span(s.progress, 0.1, 0.6)`; in a story use `s.position` |
| Type floating on the scene | `Panel` | `at="top-right"`, no `glass`; the halo keeps it legible over the scene |
| The step being told | `useScrollStep` | React state for the panel's words; never for motion |
| The closing number | `Stat` | `label`, `value`, `note`; or the number set by hand at `text-[clamp(4rem,16vw,14rem)]` |

The shell is not a starter: write it as your `App.tsx` and put the form's layout in `Body.tsx`.

```tsx
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Mesh } from "three";
import { Film, Glow, Grain, Metal, Panel, Scene, Stage, span, useScroll } from "aurora/kit";
import Body from "./Body";

// The cinematic look: a cold open on film, a full-screen stage where a dark body slides across one warm light as the
// reader scrolls, quiet type floating on it, the form's layout, and one fine grain over everything.
const OPENING = { kicker: "A film in five steps", title: "The longest shadow" };
const PANEL = { kicker: "Totality", line: "For seven minutes, the sun goes out." };

function Sky() {
  const s = useScroll();
  const moon = useRef<Mesh>(null);
  // read the live scroll value every frame; never as React state
  useFrame(() => { if (moon.current) moon.current.position.x = 3.2 - 3.2 * span(s.progress, 0.1, 0.6); });
  return (
    <>
      <mesh><sphereGeometry args={[1.4, 64, 64]} /><Glow color="--accent" intensity={1} /></mesh>
      <mesh ref={moon} position={[3.2, 0, 1.5]}><sphereGeometry args={[1.3, 64, 64]} /><Metal tone="dark" /></mesh>
    </>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-page font-body text-ink">
      <Grain tone="cool" opacity={0.04} />
      <Film aspect="full" tint="amber" weave={0} flicker={0.25}>
        <header className="grid min-h-[70vh] place-items-center px-6 text-center">
          <div>
            <p className="text-sm text-ink-2">{OPENING.kicker}</p>
            <h1 className="mt-3 font-display text-[clamp(3rem,9vw,9rem)] leading-[0.9] tracking-[-0.02em]">{OPENING.title}</h1>
          </div>
        </header>
      </Film>
      <Stage scene={<Scene camera={[0, 1.5, 9]} autoRotate={false}><Sky /></Scene>}>
        <Panel at="top-right">
          <div className="text-sm text-muted">{PANEL.kicker}</div>
          <div className="font-display text-3xl tracking-tight">{PANEL.line}</div>
        </Panel>
      </Stage>
      <main><Body /></main>
    </div>
  );
}
```

## Never

- Purple-to-blue gradients or glow blobs with no light source in the subject.
- Busy UI chrome over the scene; let it breathe.
- Text over the brightest part of the scene without a halo.
- Fast, snappy motion: it breaks the film.
- A 3D scene boxed in a card, or wrapped in `Film` (the tint would grey out the light).
- Gate weave or heavy flicker on the cold open: that is a silent film, not a trailer.

## Make it yours

- **The light** is your subject's: amber sun, blue ion engine, red planet, white studio key.
- **The camera path** is planned for your subject's signature moment (the moon sliding into line, the product turning to face the reader).
- **The cold open** can drop the tint (`tint="silver"`) for archive footage, or go without `Film` for a modern product.
- **The stage** can lean blue-black for space, brown-black for fire, green-black for the deep sea.
- **The ending** is your one number or line, full screen.

## Example

`examples/cinematic.md` (a solar eclipse: a 3D scene behind the steps, the moon gliding into line as the reader scrolls, a full-screen number to end).
