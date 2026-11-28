---
title: Fluid
when: the calm Apple-like default for tools, settings, calculators, products and interactive explainers, with translucent material, tight display type, one accent for what you can press and springs on everything you touch
tags: fluid, apple, clean, minimal, material, glass, springs, product, settings, tool, calculator, app, calm, modern, default
pairs: form/what-if, form/explainer, form/monitor, form/landing, form/inspector, motion/fluid, motion/materialize
avoid: motion/stepped
kit: Surface, Card, Display, Press, Sheet, Pane, Segmented, Toggle, Counter
---
# Fluid

## When it fits

A tool, a product or a page people touch: settings, a calculator, a what-if, a monitor, an explainer with controls, a product page. The mood is "calm, content-first, physically honest". It is the safe default when nothing else matches, because restraint never clashes with content. Give way to another look when the subject lives in texture or period (a fable, early cinema, a game).

## How it works

**Palette:** no page colour, so the stage follows the reader's light or dark choice. One accent marks what you can press, nothing else; the second and third series colours feed the mesh. `palette.accent` is the light stage's; `DARK_ACCENT` in `App.tsx` is a lighter blue for the dark stage, so text on a filled accent (`text-page`) reads on both.

```json
"palette": { "accent": "#0066cc", "series": ["#0066cc", "#8e5cf7", "#2fbf8f"] }
```

**Fonts:** `"fonts": { "display": "Inter Tight", "body": "Inter", "mono": "JetBrains Mono" }`. Alternatives: Geist with Geist Mono.

**Layout:** a reading column of about 680px for prose, sections 96–160px apart on desktop, no rules between sections: whitespace and weight carry the hierarchy. One radius family, nested (inner radius = outer minus padding).

**Motion character:** springs only, bounce 0 unless something was thrown. Press feedback on pointer-down. One `Stagger` on the opening, nothing else moves on its own. Under reduced motion the mesh holds still and the springs become instant.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| Soft, slow colour field behind the top only | `Surface` | `kind="mesh"` in an absolute 720px layer at the top; drifts over 60s, still under reduced motion |
| Translucent chrome, not boxes | `Pane` | the status pill: `level="thin"` (blur 12px), `rounded-full`, over the mesh; `regular` (blur 20px, saturate 180%) for a bar or panel, `thick` for big panels |
| Size-specific tracking on every heading and label | `Display` | `size="hero"` (−0.03em, lh 1.05), `title`, `headline`, `body` (17px), `caption` (13px, +0.01em) |
| Instant press feedback | `Press` | scale 0.97 on pointer-down, snappy spring; wraps every button |
| Material cards with a bright top edge | `Card` | the footer card, `px-5 py-4`; `onPress` makes a whole card a button (then nothing pressable inside it) |
| Details in a sheet that leaves the way it came | `Sheet` | `detents={[0.5, 0.92]}`, flick to a detent, Esc or throw down to close |
| Choices with a sliding thumb | `Segmented` | two to five `options`, `label`; the thumb moves on `SPRINGS.default` |
| Settings rows | `Toggle` | `label`, `on`, `onChange`; stack rows in a `Card` |
| Numbers that roll | `Counter` | `value`, `format`; tabular figures, so the width holds |

```tsx
import { useState } from "react";
import { Card, Display, Pane, Press, Sheet, Surface } from "aurora/kit";
import Body from "./Body";

// Fluid: the calm default. A soft mesh field behind the top of the page, a material status pill, the form's layout over
// it, and a material card at the foot whose button raises a sheet. One accent for what you can press; springs on touch.
const STATUS = "Live · updated today";
const ABOUT = { title: "About this page", text: "What it shows, where the numbers come from and when they were last updated." };
const FOOTER = { line: "Figures as of today. Sources and method are under About.", action: "About" };
// palette.accent is the light stage's; the dark stage takes a lighter blue so text-page on the accent still reads
const DARK_ACCENT = "#0a84ff";

export default function App() {
  const [about, setAbout] = useState(false);
  return (
    <div className="relative min-h-screen bg-page font-body text-ink">
      <style>{`.dark { --accent: ${DARK_ACCENT}; }`}</style>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[720px]">
        <Surface kind="mesh" />
      </div>
      <div className="relative">
        <div className="mx-auto max-w-6xl px-5 pt-6 md:px-10">
          <Pane level="thin" className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5">
            <span aria-hidden className="h-2 w-2 rounded-full bg-good" />
            <Display size="caption" className="text-ink">{STATUS}</Display>
          </Pane>
        </div>
        <main>
          <Body />
        </main>
        <footer className="mx-auto max-w-6xl px-5 pb-12 pt-6 md:px-10">
          <Card className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
            <Display size="caption">{FOOTER.line}</Display>
            <Press>
              <button type="button" onClick={() => setAbout(true)} className="kit-focus rounded-full bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] px-4 py-1.5 text-[15px] font-semibold text-accent">
                {FOOTER.action}
              </button>
            </Press>
          </Card>
        </footer>
      </div>
      <Sheet open={about} onClose={() => setAbout(false)} detents={[0.5, 0.92]}>
        <div className="mx-auto flex max-w-[560px] flex-col gap-3 pt-1">
          <Display size="title" as="p">{ABOUT.title}</Display>
          <Display size="body">{ABOUT.text}</Display>
        </div>
      </Sheet>
    </div>
  );
}
```

Inside the form's layout, use `Display` for headings, `Segmented` and `Toggle` for inputs, `Counter` for any number that changes, and `Card` instead of bordered boxes.

## Never

- Cards with a visible 1px grey border and a flat fill: use `Card` or `Pane`, which blur and catch the light.
- A hero headline at default letter-spacing with a line height of 1.4 or more: set it with `Display size="hero"`.
- Something that bounces when nobody threw it: a modal that overshoots, hover wobbles.
- The accent on headings, icons and decoration: it marks what you can press, nothing else.
- A toggle or segmented control that snaps or eases on a CSS curve, or a sheet that leaves by a different side.
- Neon gradients, glows or a dark page with purple blobs: that is a generic SaaS page, not Fluid.

## Make it yours

- **The accent** comes from the product: a health app's green, a finance tool's deep blue, a music app's red. Set `palette.accent` for the light stage and `DARK_ACCENT` a step lighter for the dark one.
- **The mesh colours** are the second and third series colours: keep them soft (saturation under about 60% on light).
- **The footer card** says where the figures come from; its button opens whatever the reader needs on the side.
- **The sheet** holds sources, settings or a detail view, never the main content.
- **The signature moment** is one thing you touch: a `Segmented` that changes the whole page, a number that rolls.

## Example

`examples/elements.md`, chapter 01 (an earbuds settings screen: mesh field, battery `Counter`s in a `Card`, a `Segmented` listening mode, `Toggle` rows and a find-my sheet).

## Starter

Design item `page`, files `App.tsx` (the mesh, the status pill, the footer card and the sheet), `Body.tsx` (the form's layout) and `content.ts` (its words and numbers).

- `App.tsx` anchor `const STATUS = "Live · updated today";`: the line in the material pill at the top; say what state the page is in.
- `App.tsx` anchor `const ABOUT = { title: "About this page", text: "What it shows, where the numbers come from and when they were last updated." };`: what the sheet says.
- `App.tsx` anchor `const FOOTER = { line: "Figures as of today. Sources and method are under About.", action: "About" };`: the line in the footer card and the label of its button.
- `App.tsx` anchor `const DARK_ACCENT = "#0a84ff";`: the accent on the dark stage; keep it light enough that dark text on it reads.

Each anchor is a whole line that occurs exactly once in `App.tsx`: use it as the `find` of an `editFile` edit and put your line in `replace`. `Body.tsx` and `content.ts` come from the form's skeleton; the form's `## Skeleton` section (in `start`'s result, and in the form's recipe) gives the shape to fill `content.ts` with.

The palette and fonts are on the view; change them with patch to fit the subject.
