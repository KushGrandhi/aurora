---
title: Brutalist
when: a loud brutalist look, acid yellow on black, huge condensed caps and thick blocky borders, for bold statements, energy, sport, music, protest and cycles you drag
tags: brutalist, bold, loud, raw, acid, neon yellow, black, condensed, poster, sport, music, protest, energy, punk, heavy borders, statement
pairs: form/ranking, form/landing, form/explainer, motion/stepped, motion/fluid
avoid: motion/draw-on
kit: Press, Draggable, Reveal
---
# Brutalist

## When it fits

A subject with **force and attitude**: energy, sport, music, a protest, a bold product, a cycle the reader drags around. The mood is "loud, kinetic, proud". The genre is the gig poster and the raw web: huge type, blocks, no polish for its own sake.

## How it works

**Palette:** black, white ink, one acid accent.

```json
"palette": { "page": "#0b0b0b", "ink": "#f2f2f2", "accent": "#e6ff2b" }
```

**Fonts:** a condensed poster face in caps, a mono for body: `"fonts": { "display": "Anton", "body": "Chivo Mono" }`. Alternatives: Bebas Neue, Big Shoulders Display over Space Mono.

**Surface:** flat black. Structure from thick borders (`border-[3px]` to `border-b-[10px]` in the accent).

**Materials:** solid blocks. Selected states invert (accent fill, page-coloured text). No shadows, no blur, no glass.

**Components:**
- A headline in uppercase condensed caps, enormous (`text-[clamp(56px,11vw,168px)] leading-[0.82]`), one word in the accent.
- Segmented controls as abutting bordered blocks (`-ml-[3px]` to share borders); the chosen one filled.
- Readouts as giant numbers in the accent, with a small uppercase mono line above.
- A big direct-manipulation control (a dial hand, a slider handle) the reader drags; arrow keys work.

**Motion character:** hard and immediate. Things snap; presses respond instantly (`Press` with `scale` 0.95); a dragged handle follows the pointer exactly and can be thrown (`Draggable`). Short, decisive springs, or stepped motion for a raw feel.

## Never

- Rounded corners, gradients, soft shadows, glass.
- More than one accent.
- Small, polite type for the main message.
- Slow, floaty easing.
- Text over the accent without inverting it (keep contrast).

## Make it yours

- **The accent** can be hot pink, safety orange or electric blue; pick what the subject shouts.
- **The ground** can flip to the accent with black type for one section.
- **The headline** is a statement, not a topic.
- **The control** is the subject's own: a dial for a day, a fader for sound, a lever for force.
- **The borders** can be thicker or thinner to set the volume.

## Example

`examples/dial.md` (a 24-hour power dial: acid yellow on black, Anton over Chivo Mono, blocky borders, a hand you drag).
