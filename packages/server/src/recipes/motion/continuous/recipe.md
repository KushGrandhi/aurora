---
title: Continuous
when: continuous running motion for a living mechanism or simulation, an engine turning, water flowing, orbits, particles or a physics model the reader can play, pause and speed up
tags: continuous, running, loop, simulation, physics, mechanism, engine, flow, orbit, particles, live animation, clock, play pause, game, toy, ecosystem
pairs: form/mechanism, form/explainer, look/cinematic-dark, look/seismograph
avoid: form/reference
kit: useClock, ControlBar, Scrubber, Grab, PhaseDial, Panel, Stage, Scene, useFluid
---
# Continuous

## When it fits

A thing that **runs**: an engine, a heart beating, planets orbiting, water flowing through pipes, traffic, a predator-prey model, a game-like toy. The motion is the explanation, so it keeps going while the reader watches, and they can pause, step, scrub and speed it up.

## How it works

**One number:** drive everything from one value that advances with time, and compute every position from it with pure functions in `model.ts` (piston height from crank angle, planet position from days). Nothing keeps its own separate timer.

**Smooth and stepped reads:** in 3D, move meshes in `useFrame` from `clock.ref.current` (exact every frame); use `clock.t` (about 20 updates a second) for text and colours. Outside 3D, one `requestAnimationFrame` loop reads the clock and writes attributes directly.

**Safe stepping:** `const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))`; wrap with `((x % n) + n) % n`; clamp computed indexes.

**Simulations:** step the model on a fixed timestep (accumulate `dt`, step in 1/60 s chunks) so results don't depend on frame rate; seed any randomness from a fixed table.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| One clock for everything | `useClock` | `useClock({ speed: 120, period: 720, playing: !reduced })`: `speed` units a second, wraps at `period`; `clock.ref.current` exact, `clock.t` for text |
| Play, pause, step and speed | `ControlBar` | `clock`, `onStep={() => clock.step(30)}`, `stepLabel="Next stroke"`, `speeds={[{ label: "Slow", value: 40 }, …]}` |
| The moments that matter, on a timeline | `Scrubber` | `clock`, `marks={[{ at: 0, label: "Intake" }, …]}`, `label="Crank angle"`; dragging pauses, arrows step |
| Where the cycle is | `PhaseDial` | `phases={[{ name: "Intake", color: "--s1" }, …]}`, `value={clock.t / 720}`, `size={80}` |
| Turn time by hand in 3D | `Grab` | `<Grab clock={clock} rate={1.5} momentum>` around the crank mesh; a throw coasts briefly |
| Controls on a 3D stage | `Panel`, `Stage`, `Scene` | `<Panel at="bottom" glass>` holding the bar and scrubber over `<Stage scene={<Scene>…</Scene>}>` |
| Start paused under reduced motion | `useFluid` | `const { reduced } = useFluid()`; pass `playing: !reduced`, and the reader presses play |

Under reduced motion the clock starts paused and nothing flashes; the reader presses play, or steps.

```tsx
import { useEffect, useRef } from "react";
import { ControlBar, PhaseDial, Scrubber, useClock, useFluid } from "aurora/kit";

// One crank angle drives the whole drawing: the clock advances it, one animation loop turns it into positions and
// writes them straight to the SVG (no React state per frame), and the controls play, step, scrub and speed it up.
const PERIOD = 720; // degrees in a four-stroke cycle
const PHASES = [{ name: "Intake", color: "--s1" }, { name: "Compression", color: "--s2" }, { name: "Power", color: "--accent" }, { name: "Exhaust", color: "--s3" }];
const MARKS = PHASES.map((p, i) => ({ at: (i * PERIOD) / 4, label: p.name }));
const pistonY = (deg: number) => 60 + 40 * Math.cos((deg * Math.PI) / 180); // pure: the model, from the one number

export default function Engine() {
  const { reduced } = useFluid();
  const clock = useClock({ speed: 120, period: PERIOD, playing: !reduced });
  const piston = useRef<SVGRectElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      piston.current?.setAttribute("y", String(pistonY(clock.ref.current)));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [clock.ref]);
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-6">
        <svg viewBox="0 0 120 160" className="h-48 w-auto" role="img" aria-label="A piston moving in its cylinder">
          <rect x="30" y="10" width="60" height="140" fill="none" stroke="var(--ink-2)" strokeWidth="2" />
          <rect ref={piston} x="34" y="60" width="52" height="30" fill="var(--accent)" />
        </svg>
        <PhaseDial phases={PHASES} value={clock.t / PERIOD} />
      </div>
      <Scrubber clock={clock} marks={MARKS} label="Crank angle" />
      <ControlBar clock={clock} onStep={() => clock.step(PERIOD / 4)} stepLabel="Next stroke" />
    </div>
  );
}
```

## Never

- Move 3D meshes from `clock.t` (it stutters); use `clock.ref.current`.
- Several independent timers that drift apart.
- Full-viewport loops near 0.2 Hz behind text, or anything flashing.
- Run with no pause control.
- Let a negative or huge `dt` push the state out of range.

## Make it yours

- **The number** is the mechanism's own: crank angle, heartbeat phase, day of the year, generation.
- **The speed** is set so one cycle is easy to follow (a 4,000 rpm engine slowed to one turn a second).
- **The marks** on the scrubber are the moments your explanation is about.
- **The grab** goes on what a hand would move.
- **The look** decides the feel: glowing gas on a cinematic stage, phosphor traces on a terminal, bright gears in a picture book.

## Example

`examples/mechanism.md` (a V8 engine running from one crank angle, with a scrubber, controls and a grabbable crank), `examples/explainer.md` (a 2D engine cycle with play, step and speed).
