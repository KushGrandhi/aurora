---
title: Field guide
when: a botanical field guide or museum plate look, deep green with cream italic serif and gold, hand-drawn specimens, for nature, plants, animals, food, collections and catalogues
tags: field guide, botanical, nature, plants, animals, birds, specimens, museum, natural history, tea, wine, herbarium, illustration, catalogue
pairs: form/reference, form/story, form/inspector, motion/materialize, motion/draw-on
avoid: motion/stepped
kit: Grain, Boil, Materialize, Press, Reveal, Picker, Paint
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

**Layout:**
- A plate label in small tracked caps in the accent ("Plate II · Camellia sinensis") over an italic display headline (`text-[clamp(44px,7vw,96px)] leading-[0.9]`).
- Gold hairline rules (`color-mix(in oklab, var(--accent), transparent 55%)`). Specimens in a numbered grid split by hairlines (`gap-px` over a hairline background), each with its drawing, a number, the name in italic and two facts.
- Specimens are SVG paths with 1.4px gold strokes and thinner veins at lower opacity, no fill. Search as an underlined field, filters as text chips underlined when chosen.

**Motion character:** patient, printed and hand-drawn. One warm grain over the page like a printed plate; the specimen drawings boil softly, as if inked by hand; the detail materializes. Gentle springs (no bounce). The grid stays still while filtering. Under reduced motion the boil and grain hold still and the detail appears by opacity alone.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| The printed plate: a warm grain over everything | `Grain` | `tone="warm" opacity={0.05}`, once, anywhere in the page |
| Drawings that look inked by hand | `Boil` | `amount={1} fps={8}` around each specimen `svg` (small things only, never the grid or the page) |
| The picked specimen's detail comes and goes in place | `Materialize` | `show={picked !== null}`; fades, grows from 0.96 and clears an 8px blur, and leaves the same way |
| Specimen tiles that give on press | `Press` | `scale={0.98}` around each tile's button |
| The plate label and headline arrive once | `Reveal` | `spring="gentle"` |
| A family rail beside the detail | `Picker` | `items` (`id`, `label` the Latin name, `hint` the family), `value`, `onChange`, `label="Specimens"` |
| A specimen in 3D | `Paint` | `<Paint color="--s2" />` on soft, matte geometry |

The shell is not a starter: write it as your `App.tsx` and put the form's layout in `Body.tsx`.

```tsx
import { useState } from "react";
import { Boil, Grain, Materialize, Press, Reveal } from "aurora/kit";
import Body from "./Body";

// Field guide: a natural-history plate under one warm printed grain. A plate label and an italic headline, a
// specimen drawn in gold that boils softly as if inked by hand, its notes materializing on request, then the form.
const PLATE = { label: "Plate II · Camellia sinensis", title: "The tea plant", notes: "Leaves 5–10 cm, serrate, glossy above; picked as two leaves and a bud." };

function Leaf() {
  return (
    <svg viewBox="0 0 120 200" width={120} height={200} fill="none" stroke="var(--accent)" strokeWidth={1.4} strokeLinecap="round" role="img" aria-label="A tea leaf">
      <path d="M60 190 C58 150 60 110 60 20" />
      <path d="M60 20 C20 60 18 130 60 170 C102 130 100 60 60 20 Z" />
      <path d="M60 60 L40 76 M60 90 L36 108 M60 120 L42 136 M60 60 L80 76 M60 90 L84 108 M60 120 L78 136" strokeWidth={0.8} opacity={0.7} />
    </svg>
  );
}

export default function App() {
  const [notes, setNotes] = useState(false);
  return (
    <div className="min-h-screen bg-page font-body text-ink">
      <Grain tone="warm" opacity={0.05} />
      <header className="mx-auto grid max-w-6xl items-center gap-8 border-b border-[color-mix(in_oklab,var(--accent),transparent_55%)] px-5 py-10 md:grid-cols-[1fr_auto] md:px-10">
        <Reveal spring="gentle">
          <p className="text-xs uppercase tracking-[0.24em] text-accent">{PLATE.label}</p>
          <h1 className="mt-3 font-display text-[clamp(44px,7vw,96px)] italic leading-[0.9]">{PLATE.title}</h1>
          <Press scale={0.98}>
            <button type="button" onClick={() => setNotes(!notes)} aria-expanded={notes} className="mt-5 border-b border-accent pb-0.5 text-sm text-accent">
              {notes ? "Hide the notes" : "Read the notes"}
            </button>
          </Press>
          <Materialize show={notes}><p className="mt-3 max-w-md text-ink-2">{PLATE.notes}</p></Materialize>
        </Reveal>
        <div className="justify-self-center"><Boil amount={1} fps={8}><Leaf /></Boil></div>
      </header>
      <main><Body /></main>
    </div>
  );
}
```

## Never

- Photos or external images: draw the specimens.
- Bright saturated colours or neon.
- Bold sans headlines; the voice is the italic serif.
- `Boil` around the whole grid or a chart: it re-draws what it wraps every frame, so wrap one drawing at a time.
- Busy animation on browsing; the grid stays still while filtering.
- Emoji as specimen marks.

## Make it yours

- **The ground** follows the habitat: deep green for forest, sea blue for shells, parchment for a herbarium, slate for minerals.
- **The specimen drawing** is drawn from your subject's real shapes (a leaf, a feather, a cap and gills).
- **The plate label** uses your collection's real names and numbering.
- **The comparison** fits the subject: a flavour wheel, a wingspan bar, a bloom calendar.
- **The hand** can be steadier (`amount={0.6}`) for an engraving, or looser (`amount={1.8}`) for a field sketch.

## Example

`examples/fieldguide.md` (a field guide to tea: numbered specimen grid, drawn leaves, a family filter, a flavour wheel).
