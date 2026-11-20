---
title: Field guide
when: a botanical field guide or museum plate look, deep green with cream italic serif and gold, hand-drawn specimens, for nature, plants, animals, food, collections and catalogues
tags: field guide, botanical, nature, plants, animals, birds, specimens, museum, natural history, tea, wine, herbarium, illustration, catalogue
pairs: form/reference, form/story, form/inspector, motion/materialize, motion/draw-on
avoid: motion/stepped
kit: Surface, Materialize, Reveal
---
# Field guide

## When it fits

A **collection of living or natural things** people browse and compare: plants, birds, mushrooms, teas, wines, minerals, cheeses. Also a nature story. The mood is "curious, patient, illustrated". The genre is the natural-history plate: numbered specimens, Latin names, fine line drawings.

## How it works

**Palette:** deep forest green, cream ink, gold accent, a dusty pink and a sage for the second and third series.

```json
"palette": { "page": "#0f2a22", "ink": "#f1e9d2", "accent": "#d9a441", "series": ["#d9a441", "#e78fa5", "#8fc1a9"] }
```

**Fonts:** an italic Garamond for display, a plain sans for body: `"fonts": { "display": "Cormorant Garamond", "body": "Karla" }`. Alternatives: EB Garamond, Libre Caslon over Work Sans.

**Surface:** flat, or `Surface kind="paper"` faint for a herbarium sheet; gold hairline rules (`color-mix(in oklab, var(--accent), transparent 55%)`).

**Materials:** fine line drawings. Specimens are SVG paths with 1.4px gold strokes and thinner veins at lower opacity, no fill. In 3D, matte `Paint` and soft light.

**Components:**
- A plate label in small tracked caps in the accent ("Plate II · Camellia sinensis"), over an italic display headline (`text-[clamp(44px,7vw,96px)] leading-[0.9]`).
- Specimens in a numbered grid separated by hairlines (`gap-px` over a hairline background), each with its drawing, a number, the name in italic and two facts.
- Search as an underlined field, no box.
- Filters as text chips with an underline when chosen.
- A detail panel comparing the pick with its family (a wheel or bars) in gold over pink.

**Motion character:** patient. The detail materializes (fade, slight grow, blur clearing), drawings can draw on once. Gentle springs (0.5 to 0.6 s, no bounce). Nothing loops.

## Never

- Photos or external images: draw the specimens.
- Bright saturated colours or neon.
- Bold sans headlines; the voice is the italic serif.
- Busy animation on browsing; the grid stays still while filtering.
- Emoji as specimen marks.

## Make it yours

- **The ground** follows the habitat: deep green for forest, sea blue for shells, parchment for a herbarium, slate for minerals.
- **The specimen drawing** is drawn from your subject's real shapes (a leaf, a feather, a cap and gills).
- **The plate label** uses your collection's real names and numbering.
- **The comparison** fits the subject: a flavour wheel, a wingspan bar, a bloom calendar.
- **The accent** can be copper, rose or moss instead of gold.

## Example

`examples/fieldguide.md` (a field guide to tea: numbered specimen grid, drawn leaves, a family filter, a flavour wheel).
