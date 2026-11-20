---
title: Cinematic dark
when: a dark cinematic film look, near-black stage with a warm light and a 3D scene, huge type and slow camera moves, for space, astronomy, products, launches and dramatic stories
tags: cinematic, dark, film, movie, space, astronomy, night, dramatic, 3d scene, product film, launch, epic, moody, premium, trailer
pairs: form/story, form/mechanism, form/landing, motion/scroll-scrub, motion/continuous
avoid: form/monitor
kit: Stage, Scene, Panel, Stat, Glow, Metal, useScroll, useScrollStep, span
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

**Surface:** darkness. Depth from a soft radial light in the accent behind the subject (`radial-gradient(… color-mix(in oklab, var(--accent), transparent 85%) …)`), and the 3D scene's own light.

**Materials:** light and metal. `Glow` for what emits (sun, flame, engine), `Metal` dark and polished for objects, `Glass` for atmospheres. Panels are plain type on the stage with a halo, not boxes.

**Components:**
- The stage full screen (`Stage` with a `Scene`), panels floating on it (`Panel at="top-right"`), at most three.
- One enormous line or number per screen (`text-[clamp(3rem,9vw,9rem)] leading-[0.9] tracking-[-0.02em]`), then quiet body text in `text-ink-2`.
- Step readouts ("Step 2 of 5") small and muted.
- A full-screen number to end.

**Motion character:** heavy and slow, like a camera on a crane. The scene moves with the scroll (`useScroll` read in `useFrame`, keyframes blended with `span`), 0.8 to 1.6 s eases (`[0.16, 1, 0.3, 1]`), long travel, orbits and fly-ins. No bounce.

## Never

- Purple-to-blue gradients or glow blobs with no light source in the subject.
- Busy UI chrome over the scene; let it breathe.
- Text over the brightest part of the scene without a halo.
- Fast, snappy motion: it breaks the film.
- A 3D scene boxed in a card.

## Make it yours

- **The light** is your subject's: amber sun, blue ion engine, red planet, white studio key.
- **The camera path** is planned for your subject's signature moment (the moon sliding into line, the product turning to face the reader).
- **The type** can be louder (Bebas Neue) for sport, quieter (Inter Tight) for a premium product.
- **The stage** can lean blue-black for space, brown-black for fire, green-black for the deep sea.
- **The ending** is your one number or line, full screen.

## Example

`examples/cinematic.md` (a solar eclipse: a 3D scene behind the steps, the moon gliding into line as the reader scrolls, a full-screen number to end).
