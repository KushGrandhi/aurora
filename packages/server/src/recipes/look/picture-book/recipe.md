---
title: Picture book
when: a bright, friendly picture-book look for kids and families, sky blue, rounded type, chunky buttons and big simple shapes, playful and warm
tags: picture book, kids, children, playful, friendly, fun, school, family, cartoon, colourful, rounded, cute, beginner, simple, bright
pairs: form/what-if, form/explainer, form/story, motion/fluid, motion/stepped
avoid: form/monitor
kit: Press, Draggable, Reveal, Stagger
---
# Picture book

## When it fits

A page for **children, families or beginners**, or any subject that should feel warm and approachable: a kids' explainer, a personal habit calculator, a school topic, a first look at something hard. The mood is "warm, curious, playful". The genre is the illustrated children's book.

## How it works

**Palette:** sky blue page, deep navy ink, a tomato-red accent; series in bright primaries.

```json
"palette": { "page": "#bfe3ff", "ink": "#1b2a6b", "accent": "#c93512" }
```

**Fonts:** a rounded display, a rounded body: `"fonts": { "display": "Fredoka", "body": "Nunito" }`. Alternatives: Baloo 2, Quicksand, Gochi Hand for notes.

**Surface:** flat colour, with big simple shapes drawn in SVG (hills, clouds, waves) as layers behind the content.

**Materials:** soft cut paper. Cards are rounded (`rounded-[28px]`) in a lighter tint of the page with a solid offset shadow (`shadow-[0_4px_0_color-mix(in_oklab,var(--ink),transparent_82%)]`) instead of a blur. In 3D, `Paint` in bright colours, soft and rounded geometry.

**Components:**
- A headline with one phrase on a tilted accent label (`inline-block -rotate-2 rounded-2xl bg-accent px-3 text-white`).
- Chunky round buttons (44px and up), navy for less and accent for more, that press down (`active:translate-y-0.5`, or `Press`).
- Big numbers in the display face with the unit in heavy body type.
- A physical picture of the result (a tank filling, a stack, a creature growing).
- Body text 17 to 19px, bold-ish (600), short sentences.

**Motion character:** springy and playful. Entrances arrive on a gentle spring with no bounce; only things the reader taps or throws bounce. Layers fill on a spring, buttons squash on press. Gentle loops only on small decorative bits, never behind text.

## Never

- Small text or thin weights.
- Dark, moody palettes or harsh contrast blocks.
- Sarcasm or jargon in the copy.
- Bounce on things nobody touched, or constant wiggling.
- Emoji in place of a real drawing for the main picture (small emoji labels are fine).

## Make it yours

- **The page colour** comes from the subject's world: grass green for animals, sunset orange for space, sand for the beach.
- **The picture** is the subject's own object, drawn big and simple.
- **The words** speak to the age of the reader.
- **The accent** is the subject's warmest colour.
- **The buttons and controls** fit the action: tap to add, drag to fill, spin to choose.

## Example

`examples/water.md` (how much water is your day: sky blue, Fredoka over Nunito, chunky steppers, a tank filling layer by layer).
