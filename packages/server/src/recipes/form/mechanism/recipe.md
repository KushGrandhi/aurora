---
title: Mechanism
when: a physical machine, organ or object shown in 3D, explained part by part as the reader scrolls, with a part they can grab and turn
tags: mechanism, 3d, machine, engine, physical object, anatomy, heart, gearbox, solar system, how a thing works, cutaway, parts
pairs: motion/continuous, motion/scroll-scrub, look/cinematic-dark
avoid: form/reference
kit: Stage, Scene, Panel, Stat, Metal, Glass, Glow, Paint, Label, useClock, ControlBar, Scrubber, Grab, useStory, useScroll, span
---
# Mechanism

## When it fits

The subject is a **physical thing** with parts that move: an engine, a heart, a lock, a gearbox, a jet turbine, the solar system, a bicycle derailleur. The reader wants to see how it works, from the outside in. If the thing has no physical form (a protocol, an algorithm), use `form/explainer` instead.

## How it works

**Layout:** a `story` section whose first item is a 3D `Stage` that stays pinned while short steps scroll past (`variant: "behind"` is the default for a design; kit panels keep clear of the steps). After the story, a `callout` or a short grid that lands the point. Or, as a whole page, the stage fills the first screen with panels on it.

**The scene:** `Scene` gives studio light, reflections, a soft shadow and orbit. Materials say what a part is:
- `Metal` for moving mechanical parts (`tone`: steel, dark, brass, aluminium);
- `Glass` for walls you need to see through (cylinders, chambers, a heart wall);
- `Glow` for what is hot, live or flowing (burning gas, blood, current);
- `Paint` for the one part to look at.

Show the inside with glass walls or a cut-away. Frame the object about 30° above and to one side, filling most of the stage. `Label` four to six parts.

**The model:** the mechanism as pure functions of one number in `model.ts` (crank angle, heartbeat phase). `Engine.tsx` builds the scene and moves meshes in `useFrame` from `clock.ref.current`. `App.tsx` reads `useStory()` and freezes on each step's `story.state` (which cylinder to follow, which stroke); the last step sets it all running.

**The reader's controls:** scroll for the guided path; then a `Scrubber` with the moments marked, a `ControlBar` in a glass `Panel` at the bottom, and a `Grab` on the part a hand would turn (the crank), so turning it turns time. At most three `Panel`s, with one or two `Stat`s.

## Never

- A 3D scene in a normal card: use `display: "hero"` or `"page"`, or a story's pinned item.
- Move meshes from `clock.t` (it updates 20 times a second and stutters); use `clock.ref.current` in `useFrame`.
- drei helpers that download (`Environment` presets, `Text` fonts, `useGLTF(url)`): build shapes from three.js geometry; put text in panels or `Label`.
- Label everything, or put a grid of stat boxes around the scene.
- Glass on every part: it is for what must be seen through.

## Make it yours

- **The object** is built from your subject's real proportions and parts, not the engine in the example. A heart has chambers and valves; a lock has pins and a cam.
- **The steps** follow the mechanism's own moments (intake, compression…; diastole, systole…).
- **The grab** goes on the part a person would actually move.
- **The palette** follows meaning: hot orange for combustion, venous blue and oxygen red for blood, brass and dark for a clock.
- **The camera** is set for this object: low and close for something small, high and wide for a system.

## Example

`examples/mechanism.md` (a V8 engine: glass cylinders, glowing gas, a crank you can grab, a guided story), `examples/cinematic.md` (a scene moved by the scroll).
