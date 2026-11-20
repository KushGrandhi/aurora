---
title: Continuous
when: continuous running motion for a living mechanism or simulation, an engine turning, water flowing, orbits, particles or a physics model the reader can play, pause and speed up
tags: continuous, running, loop, simulation, physics, mechanism, engine, flow, orbit, particles, live animation, clock, play pause, game, toy, ecosystem
pairs: form/mechanism, form/explainer, look/cinematic-dark, look/seismograph
avoid: form/reference
kit: useClock, ControlBar, Scrubber, Grab, PhaseDial, Stage, Scene
---
# Continuous

## When it fits

A thing that **runs**: an engine, a heart beating, planets orbiting, water flowing through pipes, traffic, a predator-prey model, a game-like toy. The motion is the explanation, so it keeps going while the reader watches, and they can pause, step, scrub and speed it up.

## How it works

**One number:** drive everything from one value that advances with time, and compute every position from it with pure functions in `model.ts` (piston height from crank angle, planet position from days). Nothing keeps its own separate timer.

**The clock:** `const clock = useClock({ speed: 120, period: 720 })` advances `speed` units a second and wraps at `period`. In 3D, move meshes in `useFrame` from `clock.ref.current` (smooth); use `clock.t` (20 updates a second) for text and colours. Outside 3D, one `requestAnimationFrame` loop reads the clock and writes attributes directly.

**Safe stepping:** `const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))`; wrap with `((x % n) + n) % n`; clamp computed indexes.

**Controls:** `ControlBar` (play/pause, step, Slow/Normal/Fast) in a `Panel at="bottom" glass`; a `Scrubber` above it with the moments that matter marked; a `Grab` on the part a hand would turn (`<Grab clock={clock} rate={1.5} momentum>`), so turning it turns time, and a throw keeps it turning briefly. `PhaseDial` shows where the cycle is.

**Simulations:** step the model on a fixed timestep (accumulate `dt`, step in 1/60 s chunks) so results don't depend on frame rate; seed any randomness from a fixed table.

**Reduced motion:** start paused, with the reader pressing play; or run at a slow speed with no flashing.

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
