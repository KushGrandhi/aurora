---
title: Sage inspector
when: a calm, clean lab-tool look, pale sage with a dot grid, a geometric sans and a mono for values, rounded frosted panels and one crimson accent, for tools, inspectors, dashboards and analysis apps
tags: sage, calm, clean, lab, tool, app, software, product ui, analysis, dot grid, rounded panels, modern, neutral, professional, apple-like
pairs: form/inspector, form/monitor, form/what-if, motion/fluid, motion/materialize
avoid: motion/stepped
kit: Surface, Pane, Press, Materialize, Picker, Tabs, Bars, SearchTable, Counter
---
# Sage inspector

## When it fits

A **working tool**: an inspector, a monitor, a calculator, an analysis app, a settings-like product page. The mood is "calm, clear, quietly confident". The genre is a well-made desktop app or a lab notebook. Close to Apple-clean, with a little more character than Fluid: a dot grid, a mono for values and a crimson line.

## How it works

**Palette:** pale sage page, deep green-black ink, one crimson accent for what crosses the line.

```json
"palette": { "page": "#eef1ec", "ink": "#14201b", "accent": "#c2364a" }
```

**Fonts:** a geometric grotesk for display, a humanist sans for body, a mono for values: `"fonts": { "display": "Space Grotesk", "body": "IBM Plex Sans", "mono": "IBM Plex Mono" }`. Alternatives: Manrope over Inter with JetBrains Mono.

**Layout:**
- A faint dot grid behind the page; the content sits on the page, not in boxes.
- A small mono kicker ("mail filter · rule-by-rule") over a semibold display headline (`text-4xl md:text-6xl tracking-[-0.02em]`), then one line in `text-ink-2`.
- One or two frosted panels for controls, `rounded-2xl`. A rail on the left, the detail on the right. Values in mono, `tabular-nums`. Sentence case throughout.

**Motion character:** fluid and quiet. Controls respond on press, panels and details come in along the same path they leave, values roll on a default spring (bounce 0, about 0.4 s). Nothing moves on its own. Under reduced motion everything settles at once, and under reduced transparency the panels turn solid.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| The dot grid behind the page | `Surface` | `kind="dots"` as a layer in the `relative` root (as a container it would clip the form's sticky parts) |
| Frosted panels show hierarchy | `Pane` | `level="thin"` for a small control panel, `regular` for the method panel; `rounded-2xl` |
| Buttons that respond on press | `Press` | default `scale` 0.97 around each button |
| Panels that come and go along one path | `Materialize` | `show={open}` around the floating `Pane` |
| A rail of items beside the detail | `Picker` | `items` (`id`, `label`, `hint`, `badge`), `value`, `onChange`, `label` |
| Switching views | `Tabs` | `tabs`, `value`, `onChange`, the view as `children` |
| Bars with the cutoff | `Bars` | `rows`, `label`, `value`, `threshold`, `thresholdLabel`, `highlight` for what crosses it |
| The list to search | `SearchTable` | `rows`, `columns` (`format`, `align: "right"` for values), `search`, `onPick`, `picked` |
| A value that rolls when the knob moves | `Counter` | `value`, `format`; inside `font-mono tabular-nums` |

The shell is not a starter: write it as your `App.tsx` and put the form's layout in `Body.tsx`.

```tsx
import { useState } from "react";
import { Materialize, Pane, Press, Surface } from "aurora/kit";
import Body from "./Body";

// Sage inspector: a lab tool on a faint dot grid. A mono kicker over a semibold headline, a frosted button that
// opens the method on a material panel along the same path it leaves, then the form's layout on the page.
const KICKER = "mail filter · rule-by-rule";
const TITLE = "Which mail gets caught";
const METHOD = { title: "How it decides", text: "Each message gets a score from its sender, links and wording. Above the cutoff it goes to spam." };

export default function App() {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative min-h-screen bg-page font-body text-ink">
      <Surface kind="dots" />
      <header className="relative mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-5 pt-10 md:px-10">
        <div>
          <p className="font-mono text-sm text-muted">{KICKER}</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] md:text-6xl">{TITLE}</h1>
        </div>
        <div className="relative">
          <Press>
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="kit-focus rounded-full bg-raised/80 px-4 py-2 text-sm font-medium ring-1 ring-hair backdrop-blur">
              {METHOD.title}
            </button>
          </Press>
          <div className="absolute right-0 top-12 z-10 w-[min(22rem,80vw)]">
            <Materialize show={open}>
              <Pane level="regular" className="rounded-2xl p-4">
                <p className="font-display font-semibold">{METHOD.title}</p>
                <p className="mt-1 text-sm text-ink-2">{METHOD.text}</p>
              </Pane>
            </Materialize>
          </div>
        </div>
      </header>
      <main className="relative"><Body /></main>
    </div>
  );
}
```

## Never

- Glass on everything: one or two frosted panels, the rest on the page.
- Saturated colour beyond the one accent.
- Uppercase tracked labels; sentence case throughout.
- Decorative animation or loops.
- Heavy shadows; hierarchy comes from material and space.
- A panel that pops in one way and vanishes another: open and close along the same path.

## Make it yours

- **The sage** can shift to the domain: pale blue for health, warm grey for finance, pale sand for retail.
- **The accent** marks what crosses the line in your subject (crimson for spam, amber for risk, green for pass).
- **The kicker** names your tool in a few lowercase words.
- **The surface** can drop the dots for a plain page, or use `contour` for geography.
- **The panels** go where your reader's controls are; don't add panels for decoration.

## Example

`examples/inspector.md` (a spam filter: pale sage, Space Grotesk over IBM Plex, a dot-grid surface, a frosted cutoff panel).
