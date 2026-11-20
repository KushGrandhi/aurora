---
title: Sage inspector
when: a calm, clean lab-tool look, pale sage with a dot grid, a geometric sans and a mono for values, rounded frosted panels and one crimson accent, for tools, inspectors, dashboards and analysis apps
tags: sage, calm, clean, lab, tool, app, software, product ui, analysis, dot grid, rounded panels, modern, neutral, professional, apple-like
pairs: form/inspector, form/monitor, form/what-if, motion/fluid, motion/materialize
avoid: motion/stepped
kit: Surface, Pane, Press, Picker, Bars, SearchTable, Tabs
---
# Sage inspector

## When it fits

A **working tool**: an inspector, a monitor, a calculator, an analysis app, a settings-like product page. The mood is "calm, clear, quietly confident". The genre is a well-made desktop app or a lab notebook. Close to Apple-clean, with a little more character.

## How it works

**Palette:** pale sage page, deep green-black ink, one crimson accent for what crosses the line.

```json
"palette": { "page": "#eef1ec", "ink": "#14201b", "accent": "#c2364a" }
```

**Fonts:** a geometric grotesk for display, a humanist sans for body, a mono for values: `"fonts": { "display": "Space Grotesk", "body": "IBM Plex Sans", "mono": "IBM Plex Mono" }`. Alternatives: Manrope over Inter with JetBrains Mono.

**Surface:** `Surface kind="dots"` (a faint dot grid) as the page container.

**Materials:** frosted panels show hierarchy. Controls sit on `Pane` (`level="thin"` for small controls, `regular` for panels) or `bg-raised/80 ring-1 ring-hair backdrop-blur` with `rounded-2xl`; the content itself sits on the page, not in a box.

**Components:**
- A small mono kicker ("mail filter · rule-by-rule") over a semibold display headline (`text-4xl md:text-6xl tracking-[-0.02em]`), then one line in `text-ink-2`.
- The knob in a frosted corner panel: a label, its value in mono, a range in the accent, and what it does ("37 of 400 caught").
- A `Picker` rail on the left, the detail on the right; `Tabs` for switching views; `SearchTable` for the list; `Bars` with the threshold.
- Values in mono, `tabular-nums`.

**Motion character:** fluid and quiet. Controls respond on press, panels and details come in along the same path they leave (`Materialize`), values change on a default spring (bounce 0, about 0.4 s). Nothing moves on its own.

## Never

- Glass on everything: one or two frosted panels, the rest on the page.
- Saturated colour beyond the one accent.
- Uppercase tracked labels; sentence case throughout.
- Decorative animation or loops.
- Heavy shadows; hierarchy comes from material and space.

## Make it yours

- **The sage** can shift to the domain: pale blue for health, warm grey for finance, pale sand for retail.
- **The accent** marks what crosses the line in your subject (crimson for spam, amber for risk, green for pass).
- **The kicker** names your tool in a few lowercase words.
- **The surface** can drop the dots for a plain page, or use `contour` for geography.
- **The panels** go where your reader's controls are; don't add panels for decoration.

## Example

`examples/inspector.md` (a spam filter: pale sage, Space Grotesk over IBM Plex, a dot-grid surface, a frosted cutoff panel).
