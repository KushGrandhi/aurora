---
title: Paper cut-out
when: flat hand-cut paper shapes layered at real depth on kraft, with torn edges, contact shadows and stop-motion pieces, for fables, children's stories, how-nature-works explainers, crafts, recipes and gentle step-by-step processes
tags: paper, cut-out, cutout, craft, handmade, collage, fable, children, family, nature, storybook, stop-motion, diorama, warm, recipe, school
pairs: form/story, form/explainer, form/landing, form/what-if, motion/stepped
avoid: form/monitor, form/inspector, motion/continuous
kit: Surface, PaperStack, Cutout, Pin
---
# Paper cut-out

## When it fits

Warmth and handmade honesty: a fable, a story for children and families, how a seed becomes a tree, a recipe or craft, a small community project, a gentle step-by-step process. The mood is "made at the kitchen table". It suits poorly when the data is dense (tables, many-series charts, monitors) or the subject is grave or precise (medicine, finance, disasters): its playfulness trivialises them.

## How it works

**Palette:** a kraft ground and near-black ink, 4–6 flat craft colours (tomato, mustard, teal, indigo, leaf) used as paper pieces, never as gradients. Midtones are other papers, not tints.

```json
"palette": { "page": "#efe6d2", "ink": "#2a2522", "accent": "#b8402b", "series": ["#b8402b", "#2e7d6b", "#2b3a67"] }
```

**Fonts:** `"fonts": { "display": "Fraunces", "body": "Nunito" }`, the display set at weight 850 inside the cut words. Alternatives: Bagel Fat One or Baloo 2 (800) over Nunito Sans.

**Layout:** horizontal bands like a diorama (sky, far hills, near hills, ground) that overlap by 8–20px and tilt a degree or three. Body text always sits on a plain paper piece (`#FBF7EE`), never straight on a busy layer. No CSS radius anywhere: corners come from the cut.

**Motion character:** stop-motion. Idle pieces re-place themselves 12 times a second (`jitter`), limbs swing on pins in held steps that land hard, layers slide by depth when the pointer moves. Press feedback stays on springs. Under reduced motion: no steps, no jitter, no parallax; edges and shadows remain.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| Fibre on the ground | `Surface` | `kind="paper"` as the page container, over `bg-page` (kraft `#efe6d2`) |
| Layers at real depth that slide like a multiplane rig | `PaperStack` | `parallax="pointer"`, height `clamp(300px, 34vw, 420px)`, `overflowX: "clip"`; bands positioned absolute |
| Edges that are cut, not drawn | `Cutout` | `edge="torn"` for hills and strips (pale fibre core at the tear), `cut` for type and limbs, `deckle` for the sheet and sky; a new `seed` per piece |
| Short contact shadows that grow with depth | `Cutout` | `depth` 0 (flat sky) to 3 (front hill); the shadows add up where pieces stack |
| Hand-cut type | `Cutout` | one piece per word, `edge="cut"`, `depth={2}`, tilted −2°..1.5°, padding `0.08em 0.22em 0.14em`, Fraunces 850 |
| A sun, a head, a wheel | `Cutout` | `shape="round"`, `edge="torn"`, `aspectRatio: "1"` |
| Text on a paper piece | `Cutout` | `color="#FBF7EE"`, `edge="deckle"`, `depth={1}`, with `--page` set to the paper so the form's backgrounds match |
| Puppet joints | `Pin` | `at={["86%", "14%"]}`, `angle` within ±25° per beat; the limb is a `Cutout` placed with its joint at the pin |
| Stop-motion idle | `Cutout` | `jitter` on one or two characters, not on text |
| A cut-paper chart | `edgePath` | `<path d={edgePath(w, h, seed, "cut")} fill="#2E7D6B" />` per bar |

```tsx
import type { CSSProperties } from "react";
import { Cutout, PaperStack, Pin, Surface } from "aurora/kit";
import Body from "./Body";

// Paper cut-out: a kraft ground, a multiplane band of torn paper (sky, sun, three hills) with the title cut one word
// per piece, a puppet on brads, the form's layout on a deckled sheet laid over the band, and a torn strip at the foot.
const TITLE = ["Made", "by", "hand"];
const COLOPHON = "Cut, layered and pinned by hand. Every piece on this page is paper.";

const C = { paper: "#FBF7EE", ink: "#2A2522", tomato: "#E8553D", mustard: "#F2B33D", teal: "#2E7D6B", indigo: "#2B3A67", leaf: "#7FA349", sky: "#BCD8D2", skin: "#EFB48A" };
const WORDS = [[C.tomato, C.paper], [C.mustard, C.ink], [C.teal, C.paper], [C.indigo, C.paper]];
const abs = (s: CSSProperties): CSSProperties => ({ position: "absolute", ...s });
const pad = (p: string) => ({ ["--kit-cut-pad" as string]: p });

export default function App() {
  return (
    <Surface kind="paper" className="min-h-screen bg-page font-body text-ink">
      <PaperStack parallax="pointer" style={{ position: "relative", height: "clamp(300px, 34vw, 420px)", overflowX: "clip" }}>
        <Cutout color={C.sky} edge="deckle" seed={2} depth={0} style={abs({ inset: "12px 12px 16% 12px" })} />
        <Cutout color={C.mustard} edge="torn" shape="round" seed={5} depth={1} style={abs({ right: "12%", top: "12%", width: "clamp(72px, 10vw, 120px)", aspectRatio: "1" })} />
        <Cutout color={C.indigo} edge="torn" seed={8} depth={1} style={abs({ left: "-10%", width: "120%", top: "58%", height: "30%", rotate: "-3deg" })} />
        <Cutout color={C.teal} edge="torn" seed={9} depth={2} style={abs({ left: "-10%", width: "120%", top: "72%", height: "24%", rotate: "2deg" })} />
        <Cutout color={C.leaf} edge="torn" seed={10} depth={3} style={abs({ left: "-10%", width: "120%", top: "86%", height: "20%", rotate: "-1.5deg" })} />
        <Cutout color={C.tomato} edge="cut" seed={41} depth={3} jitter style={abs({ left: "62%", bottom: "11%", width: 52, height: 72 })}>
          <Pin at={["50%", "4%"]}><Cutout color={C.skin} edge="cut" shape="round" seed={42} depth={1} style={abs({ left: -21, top: -42, width: 42, height: 44 })} /></Pin>
          <Pin at={["16%", "16%"]} angle={20}><Cutout color={C.mustard} edge="cut" seed={43} depth={1} style={abs({ left: -8, top: -8, width: 16, height: 50 })} /></Pin>
          <Pin at={["84%", "16%"]} angle={-140}><Cutout color={C.mustard} edge="cut" seed={44} depth={1} style={abs({ left: -8, top: -8, width: 16, height: 50 })} /></Pin>
        </Cutout>
        <div role="heading" aria-level={1} aria-label={TITLE.join(" ")} style={abs({ left: "clamp(20px, 6vw, 88px)", top: "clamp(24px, 9%, 60px)", right: 20, zIndex: 4, display: "flex", flexWrap: "wrap", gap: "10px 14px", margin: 0 })}>
          {TITLE.map((w, i) => (
            <Cutout key={i} color={WORDS[i % 4][0]} edge="cut" seed={21 + i} depth={2} style={{ rotate: `${i % 2 ? 1.5 : -2}deg`, ...pad("0.08em 0.22em 0.14em") }}>
              <span aria-hidden style={{ display: "block", font: "850 clamp(36px, 6vw, 76px)/1 var(--aurora-display)", color: WORDS[i % 4][1] }}>{w}</span>
            </Cutout>
          ))}
        </div>
      </PaperStack>
      <Cutout color={C.paper} edge="deckle" seed={7} depth={1} className="relative mx-auto -mt-8 max-w-6xl" style={{ ["--page" as string]: C.paper, ...pad("12px 6px") }}>
        <Body />
      </Cutout>
      <footer className="mx-auto max-w-2xl px-5 pb-12 pt-10">
        <Cutout color={C.mustard} edge="torn" seed={31} depth={2} style={{ rotate: "-1deg" }}>
          <p className="m-0 text-center font-semibold" style={{ color: C.ink }}>{COLOPHON}</p>
        </Cutout>
      </footer>
    </Surface>
  );
}
```

The colours live in one `C` object at the top of `App.tsx`; every piece takes its colour from it.

## Never

- A CSS `border-radius` or perfectly smooth vector edges: that is rounded cards in craft colours.
- Big diffuse shadows (blur over 12px, or straight down like elevation), or one shadow for every depth.
- Gradients or glossy highlights inside a piece, or paper with no fibre: that is flat clipart.
- Motion that glides at 60fps on eased curves with no steps or jitter: that is keyframes, not hands.
- A torn edge with a repeating tooth, or the same seed on every piece.
- Text with a drop shadow set straight on the ground or a busy layer, with no paper piece behind it.

## Make it yours

- **The craft palette** comes from the story: autumn rust and ochre, sea blues and sand, night card (`#1E2433`) for a bedtime tale.
- **The diorama** is your subject: swap the sun for a moon, the hills for waves or rooftops, add a puppet on `Pin`s.
- **The title words** are yours, each on its own colour and tilt.
- **The sheet** can be a different paper (cream, pale blue) and edge (`cut` for a notebook page).
- **The signature moment** is one piece that moves: a puppet that waves, a layer that slides to reveal the next step.

## Example

`examples/elements.md`, chapter 02 ("From seed to tree": a multiplane stack of torn hills, a cut-word title, a gardener puppet on brads, a cut-paper bar chart).

## Starter

Design item `page`, files `App.tsx` (the kraft ground, the paper diorama with the cut-word title, the sheet and the colophon strip), `Body.tsx` (the form's layout) and `content.ts` (its words and numbers).

- `App.tsx` anchor `const TITLE = ["Made", "by", "hand"];`: the title, one paper piece per word; replace with your own words.
- `App.tsx` anchor `const COLOPHON = "Cut, layered and pinned by hand. Every piece on this page is paper.";`: the line on the torn strip at the foot.

Each anchor is a whole line that occurs exactly once in `App.tsx`: use it as the `find` of an `editFile` edit and put your line in `replace`. `Body.tsx` and `content.ts` come from the form's skeleton; the form's `## Skeleton` section (in `start`'s result, and in the form's recipe) gives the shape to fill `content.ts` with.

The palette and fonts are on the view; change them with patch to fit the subject.
