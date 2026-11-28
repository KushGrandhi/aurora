---
title: Low-poly neon
when: synthwave at dusk with a violet void, faceted flat-shaded solids, glowing neon tubes and a grid racing to a banded sun, for music, games, retro computing, night and city subjects, launches and one strong 3D moment
tags: neon, synthwave, outrun, retro, low-poly, 80s, music, album, game, arcade, night, city, glow, vaporwave, 3d, launch
pairs: form/landing, form/story, motion/continuous, motion/scroll-scrub
avoid: form/inspector, form/reference, motion/stepped
kit: Stage, Scene, Panel, SynthSun, NeonGrid, LowPoly, Toon, Neon, Bloom, NeonText
---
# Low-poly neon

## When it fits

Spectacle: an album or a game, retro computing, a night-time city, energy and electricity, an event or launch page, a "journey". The glow is the point and the geometry is deliberately coarse. It suits poorly for long reading, dense data, health, young children and anything sober or precise: the dark void and the glow tire the eye.

## How it works

**Palette:** a near-black violet page, pale lilac ink, magenta and cyan tubes, a sun from gold to pink to violet. The page sets a night stage (on a light page every part turns to daylight vaporwave).

```json
"palette": { "page": "#0b0221", "ink": "#f5e9ff", "accent": "#ff2bd6", "series": ["#ff2bd6", "#00f0ff", "#ffd319"] }
```

**Fonts:** `"fonts": { "display": "Audiowide", "body": "Space Grotesk", "mono": "JetBrains Mono" }`. Alternatives: Tilt Neon over Exo 2. Uppercase labels tracked open (+0.08 to +0.18em).

**Layout:** the scene owns the opening (`Stage`, a full screen). The headline sits top-left above the horizon, never over the sun; body copy goes on a dark glass panel (`rgba(11,2,33,.66)`, blur, a 1px tube-coloured border at 40%, radius 0–4px). The form's layout follows on the night page.

**Motion character:** continuous and smooth: the grid scrolls toward you, the sun rises a little on load, the grid draws in from the horizon. Controls use the kit springs. Under reduced motion the scene holds still and keeps its glow.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| The scene owns the opening | `Stage`, `Scene` | `camera={[0, 1.6, 9]} target={[0, 1, 0]} autoRotate={false} shadows={false}`: horizon at about 40% of the height |
| Dusk sky and a banded sun | `SynthSun` | default `size={1}`; half sunk in the horizon, sparse stars, rises on load |
| Horizon grid floor | `NeonGrid` | `color="#FF2BD6" fade={42}`; lines brighten toward you and fog into the haze |
| Visible facets | `LowPoly`, `Toon` | `LowPoly jitter={0.08}` around an `icosahedronGeometry args={[1, 0]}` with `Toon color="#3D1A6E" steps={3}` |
| Silhouette ridges | `LowPoly` | `backdrop jitter={0.2}`, cones with 5 sides at z −30, `Toon color="#120327"` |
| Tubes that really glow | `Neon`, `Bloom` | `torusGeometry args={[1.2, 0.03, 8, 96]}` with `Neon color="#FF2BD6"`; `Bloom` once per scene (default strength 1.4) |
| Neon type in the page | `NeonText` | `as="p" color="#FF2BD6"`, `clamp(44px, 7vw, 88px)`, line height 0.95; one headline only |
| Text floating on the stage | `Panel` | `at="top-left"` for the headline, `at="bottom-left"` with the glass classes for one line of copy |

```tsx
import { useThree } from "@react-three/fiber";
import { Bloom, LowPoly, Neon, NeonGrid, NeonText, Panel, Scene, Stage, SynthSun, Toon } from "aurora/kit";
import Body from "./Body";

// Low-poly neon: a dusk scene owns the opening (banded sun, a grid racing to the horizon, faceted ridges and a crystal
// ringed in tubes) with one glowing headline above the horizon; the form's layout follows on the night page.
const COVER = { kicker: "Out now", title: "Night drive", line: "Synths, drum machines and a city that never quite goes dark." };
const FOOTER = "Made after midnight. Best with headphones.";

const T = { pink: "#FF2BD6", cyan: "#00F0FF", facet: "#3D1A6E", ridge: "#120327" };
const PEAKS = [[-15, 3.4], [-10, 5], [-5.5, 2.6], [5.5, 3], [10, 5.4], [15.5, 3.8]];

function World() {
  const narrow = useThree((s) => s.size.width < s.size.height); // a phone: the crystal steps in and shrinks
  return (
    <>
      <SynthSun />
      <NeonGrid color={T.pink} fade={42} />
      <LowPoly backdrop jitter={0.2}>
        {PEAKS.map(([x, h]) => <mesh key={x} position={[x, h / 2, -30]}><coneGeometry args={[h * 1.5, h, 5]} /><Toon color={T.ridge} steps={3} /></mesh>)}
      </LowPoly>
      <group position={narrow ? [1.3, 0.9, 0] : [2.8, 1.3, 0]} scale={narrow ? 0.55 : 1}>
        <LowPoly jitter={0.08}><mesh scale={[0.75, 1.1, 0.75]}><icosahedronGeometry args={[1, 0]} /><Toon color={T.facet} steps={3} /></mesh></LowPoly>
        <mesh rotation={[Math.PI / 2.3, 0, 0]}><torusGeometry args={[1.2, 0.03, 8, 96]} /><Neon color={T.pink} /></mesh>
        <mesh rotation={[Math.PI / 1.8, 0.4, 0]}><torusGeometry args={[1.45, 0.022, 8, 96]} /><Neon color={T.cyan} intensity={0.8} /></mesh>
      </group>
      <pointLight position={[-4, 3, 2]} color={T.pink} intensity={18} />
      <Bloom />
    </>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-page font-body text-ink">
      <Stage scene={<Scene camera={[0, 1.6, 9]} target={[0, 1, 0]} autoRotate={false} shadows={false}><World /></Scene>}>
        <Panel at="top-left" className="max-w-[min(30rem,calc(100%-4rem))]">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink-2">{COVER.kicker}</p>
          <NeonText as="p" color={T.pink} style={{ fontSize: "clamp(44px, 7vw, 88px)", lineHeight: 0.95, margin: "10px 0 0" }}>{COVER.title}</NeonText>
        </Panel>
        <Panel at="bottom-left" className="max-w-[min(25rem,calc(100%-4rem))] rounded-[4px] border border-[color-mix(in_srgb,var(--accent)_40%,transparent)] bg-[rgba(11,2,33,.66)] p-5 backdrop-blur-md">
          <p className="m-0 text-[16px] leading-[1.55] text-ink">{COVER.line}</p>
        </Panel>
      </Stage>
      <main>
        <Body />
      </main>
      <footer className="mx-auto max-w-6xl px-5 pb-12 pt-6 md:px-10">
        <p className="border-t border-[color-mix(in_srgb,var(--accent)_40%,transparent)] pt-4 font-mono text-xs uppercase tracking-[0.18em] text-ink-2">{FOOTER}</p>
      </footer>
    </div>
  );
}
```

The tube and facet colours live in one `T` object at the top of `App.tsx`; three.js materials take colours, not CSS variables.

## Never

- Lines that are just coloured, or a "glow" that is a CSS `box-shadow` around rectangles: tubes need `Neon` with `Bloom`.
- Smooth-shaded spheres and toruses with highlights where you cannot count the facets: wrap solids in `LowPoly` with `Toon`.
- A grid with no perspective or fade, or a flat 2D lattice on the page background.
- A flat dark background with purple accents and no horizon, sky or sun: that is the default dark page recoloured.
- Glow on body text or on every element at once: one `NeonText` headline, body text crisp.
- A tube crossing the headline or a panel, or chrome text, palm trees and VHS lines piled together.

## Make it yours

- **The tube colours** can shift: acid green and cyan for a game, amber and red for a desert drive.
- **The subject in the scene** replaces the crystal: a car, a speaker, a planet, a logo, kept low-poly and ringed in tubes.
- **The ridges** can be a city skyline (boxes in `LowPoly backdrop`) instead of mountains.
- **The cover line** names your album, game or event.
- **The signature moment** is one: the camera gliding along the grid as the reader scrolls, or the tubes striking on.

## Example

`examples/elements.md`, chapter 03 ("Night drive": a dusk scene with a banded sun, a scrolling grid, faceted mountains with a cyan crest, pylons and a crystal ringed in tubes).

## Starter

Design item `page`, files `App.tsx` (the dusk scene with its headline and glass panel, and the footer), `Body.tsx` (the form's layout) and `content.ts` (its words and numbers).

- `App.tsx` anchor `const COVER = { kicker: "Out now", title: "Night drive", line: "Synths, drum machines and a city that never quite goes dark." };`: the label, the glowing headline and the line on the glass panel.
- `App.tsx` anchor `const FOOTER = "Made after midnight. Best with headphones.";`: the line at the foot of the page.

Each anchor is a whole line that occurs exactly once in `App.tsx`: use it as the `find` of an `editFile` edit and put your line in `replace`. `Body.tsx` and `content.ts` come from the form's skeleton; the form's `## Skeleton` section (in `start`'s result, and in the form's recipe) gives the shape to fill `content.ts` with.

The palette and fonts are on the view; change them with patch to fit the subject.
