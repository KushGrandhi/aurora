# Recipes B: style references

Task 1 Step 1 of `2026-11-19-recipes-b-elements.md`. This file has one reference per look: Fluid, Paper Cut-out, Low-Poly Neon 3D and Silent Film. Builders use it to pick values. Reviewers use it to judge screenshots in the visual-bar checks (Tasks 2 to 8).

The question every reviewer asks is this: **would someone who knows the style name it from a still screenshot, without the title?** A page that only swaps the palette of the default dark page fails, whatever its tests say.

The sources are listed at the end. Everything here is a technique or trait written in our own words. Nothing copies a specific film, artwork or app screen.

Kit names in **bold** are planned in Tasks 2 to 6. Names marked *(proposed)* are additions this reference asks for (see the last section). The rest already exist in `aurora/kit`.

---

## 1. Fluid (the Apple default)

Sources: Apple's *Designing Fluid Interfaces* (WWDC 2018), *The Details of UI Typography* (WWDC 2020), the HIG pages on materials, typography and motion, and the `apple-design` skill.

**Character:** calm, content-first and physically honest. Everything you touch answers on pointer-down, follows the finger, carries momentum and can be caught mid-flight. Depth comes from translucent material, not from borders.

### Traits

| # | Trait (what you can check) | Produced by | Key values |
|---|---|---|---|
| F1 | **Size-specific tracking.** Hero type is tight, with negative letter-spacing, and caption text is slightly open. Line height shrinks as the size grows. | **`Display`** | hero 56–80 px, −0.03em, lh 1.05; title 34 px, −0.02em, lh 1.12; headline 22 px, −0.01em, lh 1.25; body 17 px, 0, lh 1.5; caption 12–13 px, +0.01em, lh 1.35. Weights: hero 700, title 600, body 400. Balanced wrap (`text-wrap: balance`) on h1–h3. |
| F2 | **Translucent material, not boxes.** Chrome and cards blur what scrolls behind them. A 1 px bright top edge catches the light, and there is no hard grey border. Bigger surfaces read as thicker: more blur and a deeper shadow. | `Pane`, **`Card`** | thin: blur 12 px, bg 55%; regular: blur 20 px + saturate 180%, bg 65%; thick: blur 30 px, bg 78%. Top edge `rgba(255,255,255,.4)` on light, `.12` on dark. Card shadow `0 1px 2px rgba(0,0,0,.06), 0 8px 24px rgba(0,0,0,.08)`. Radius 20–28 px for cards, 12 px for controls. |
| F3 | **Instant press feedback.** The scale drops on pointer-down, not on click, and returns on a snappy spring. | `Press` | scale 0.97 (cards 0.98), `SPRINGS.snappy` (bounce 0, 0.25 s) |
| F4 | **Controls with a spring thumb.** A segmented thumb or toggle knob slides with no bounce, and the knob follows a drag 1:1 before it settles. | **`Segmented`**, **`Toggle`** | thumb `SPRINGS.default` (0.4 s, bounce 0). Toggle 51×31 px, knob 27 px; the knob widens to 33 px while pressed. Segmented track: radius 9 px, thumb radius 7 px, thumb with a soft shadow `0 3px 8px rgba(0,0,0,.12)`. |
| F5 | **Momentum and rubber-band.** A flicked sheet projects (decel 0.998) to the nearest detent. Past the end it resists, with dampened travel, instead of stopping dead. | **`Sheet`**, `Draggable` | `project()`, `nearest()`, `rubberband(c=0.55)`. Release uses `SPRINGS.momentum` (bounce 0.2) only after a flick, else `default`. The background scrim dims to 30–40% and scales the page to 0.94 for a modal sheet. |
| F6 | **Same path in and out.** A sheet leaves the way it came. Popovers grow from their trigger. Material arrives with blur clearing, not a plain fade. | `Materialize`, **`Sheet`** | blur 8 px → 0, scale 0.96 → 1, opacity, `SPRINGS.default`; `transform-origin` set to the trigger |
| F7 | **Soft, slow colour field behind content.** A large multi-stop gradient drifts so slowly you notice it only between visits. It is never a busy pattern. | **`Surface kind="mesh"`** | 3–4 blurred colour blobs (blur ≥ 80 px), drift period ≥ 40 s, saturation ≤ 60% on light. Static under reduced motion. |
| F8 | **Numbers that roll.** Changing figures roll digit by digit, with tabular numerals, so the width never jumps. | **`Counter`** | per-digit spring `SPRINGS.default`; `font-variant-numeric: tabular-nums` |

### Type, colour, layout

- **Fonts:** SF is not on Google Fonts, so these are the closest open stand-ins.
  1. `Inter Tight` (display) with `Inter` (body) and `JetBrains Mono`.
  2. `Geist` with `Geist Mono`.
  3. `Instrument Sans` with `Instrument Serif`, used only for one editorial accent line.

| Token | Light stage | Dark stage |
|---|---|---|
| bg | `#F5F5F7` | `#000000` |
| surface | `#FFFFFF` | `#1C1C1E` |
| raised / grouped | `#FBFBFD` | `#2C2C2E` |
| ink / ink-2 | `#1D1D1F` / `#6E6E73` | `#F5F5F7` / `#98989D` |
| line | `#D2D2D7` | `#38383A` |
| accent | `#0071E3` | `#0A84FF` |
| mesh stops | `#E8F0FF` `#F3E8FF` `#E6FAF3` | `#0B1A3A` `#2A0F3D` `#06281F` |

- **Spacing:** use a generous 8 pt grid, with sections 96–160 px apart on desktop and 56–72 px on a phone.
- **Width:** keep the reading column to 680 px.
- **Radius:** keep one radius family, nested concentrically (an inner radius equals the outer radius minus the padding).
- **Lines:** no rules between sections. Whitespace and weight carry the hierarchy.

### Motion character

- **Timing:** springs only, no fixed-duration easing on anything you touch. Bounce is 0 by default, and 0.2 only when a gesture carried momentum.
- **On load:** use one `Stagger` of the hero lines: offset 16 px, 60 ms apart, `gentle`. Nothing else animates.
- **On press:** scale 0.97 on pointer-down, plus a highlight.
- **On scroll:** a sticky material bar fades its blur in at the scroll edge, and content reveals once (`Reveal`). No parallax beyond 0.1×.
- **Reduced motion:** cross-fades replace the slides and scales.

### Looks fake when…

1. Cards have a visible 1 px grey border and a flat fill, but no backdrop blur. Seen over a coloured background, they look like opaque boxes.
2. The hero headline has default (zero) letter-spacing and a line height of 1.4 or more, so it looks loose and "web-default".
3. Something bounces that nobody threw: a modal or menu overshoots on open, or the page has bouncy hover wobbles.
4. Accent colour is everywhere: on buttons, headings and icons. In Fluid, one accent marks interactive things only.
5. A toggle or segmented control snaps instantly, or eases on a CSS curve, with no thumb travel. Or a sheet slides out a different side from the one it came in.
6. Bonus: neon gradients, glows or a dark page with purple blobs. That is "AI SaaS", not Apple.

### Suits / doesn't

Fluid suits any subject that is a tool or a product. That includes dashboards, settings and calculators, explainers with interactive controls, monitors, finance, health and "what if" simulators. It is also the safest default when nothing matches, because restraint never clashes with content.

It suits poorly when the subject's identity lives in texture or period, such as a children's story, a history of cinema, a craft or a game. Its neutrality reads there as corporate and flattens the voice. There it should give way to a look, while its motion rules still apply underneath.

---

## 2. Paper Cut-out

Sources: cut-out animation history (NFB technique notes, multiplane practice, the stacked-glass approach of 1970s Soviet cut-out films), digital cut-out tutorials, and layered-paper short films.

**Character:** flat, hand-cut shapes layered at real depth. Each layer has a cut edge, paper fibre and a contact shadow on the layer below. Motion is stop-motion: limbs pivot on pins and frames step.

### Traits

| # | Trait (what you can check) | Produced by | Key values |
|---|---|---|---|
| P1 | **Edges that are cut, not drawn.** A scissor cut is a polyline of slightly irregular straight segments with faint corners. A torn edge is a jagged, noisy outline with a **1–3 px lighter fibre fringe** showing the paper's white core. No shape has a perfect circle, a CSS radius or an anti-aliased vector smoothness. | **`Cutout edge="cut"\|"torn"\|"deckle"`** | cut: segment length 6–14 px, jitter ±0.6 px. Torn: two-octave noise, amplitude 2–5 px, plus a fringe in `color-mix(paper, white 60%)` that is 1–3 px wide on the torn side only. Seeded and deterministic. |
| P2 | **Stacked contact shadows.** Each layer casts a short, soft shadow offset down and right. The shadow is darker where several layers stack, because the shadows add up. It is never a big diffuse "elevation" glow. | **`Cutout depth`**, **`PaperStack`** | depth 1: `1px 2px 2px rgba(40,25,10,.22)`. Depth 2: `2px 4px 4px …/.24`. Depth 3: `3px 6px 6px …/.26`, plus a tight 0 0 1px edge line `rgba(0,0,0,.18)`. Warm shadow colour, never pure black. |
| P3 | **Visible paper fibre.** Every coloured piece carries a faint grain, and lighter paper shows mottling. Each colour is flat otherwise, with no gradients inside a piece. | **`Cutout`** fibre texture, `Surface kind="paper"` for the backdrop | grain opacity 0.06–0.10 multiplied over the fill; one shared noise tile (Task 1 verdict c decides how) |
| P4 | **Limited, saturated craft palette.** There are 4–6 flat colours of construction or coloured paper on a kraft, cream or night-card ground. Midtones are hue shifts, not tints. | palette tokens, `Cutout color` | see palettes below |
| P5 | **Depth parallax by layer.** On pointer move or scroll, layers slide by depth (the back slow, the front fast), like the planes of a multiplane rig. There is no rotation in 3D and no perspective skew. | **`PaperStack parallax`** | offset = depth × 4–8 px per 100 px of pointer travel, on `SPRINGS.gentle`. Max 24 px at depth 3. Off under reduced motion. |
| P6 | **Puppet joints.** Moving parts rotate around visible brads or pins (a small dot, or a split-pin head) and never bend. | **`Pin`** | pin dot 6–8 px, darker than the piece with a 1 px highlight. Rotation ±25° max per beat. |
| P7 | **Stop-motion timing.** Motion steps at 12 fps ("on twos"). Every piece carries a tiny per-frame jitter, as if repositioned by hand. Elements land with a hard settle, not a spring wobble. | **`useStepped(12, {jitter})`**, *(proposed)* `Cutout jitter` | jitter ±0.5 px, ±0.4° per frame on idle pieces. Moves are eased in steps; no interpolation between frames. |
| P8 | **Hand-cut type.** Headlines look cut from paper: a chunky, slightly irregular face set as a `Cutout` (one piece per word or per letter), each on its own colour with a contact shadow. | **`Display`** inside **`Cutout`** | rotate each word −2°..2° by seed; letter-spacing 0 to +0.01em |

### Type, colour, layout

- **Fonts:**
  1. `Bagel Fat One` (display, cut-out letter feel) with `Nunito`.
  2. `Fraunces` (soft and wonky axes on, weight 800) with `Nunito Sans`.
  3. `Baloo 2` (weight 800) with `Atkinson Hyperlegible`.

  Body text sits on a plain paper piece, never directly on a busy layer.

| Role | Light stage (kraft / cream) | Dark stage (night card) |
|---|---|---|
| ground | `#EFE6D2` | `#1E2433` |
| paper (text card) | `#FBF7EE` | `#F4EBDC` |
| ink | `#2A2522` | `#F4EBDC` on ground, `#2A2522` on paper |
| layer 1 (tomato) | `#E8553D` | `#D9573F` |
| layer 2 (mustard) | `#F2B33D` | `#E8A33D` |
| layer 3 (teal) | `#2E7D6B` | `#6FA8A0` |
| layer 4 (indigo) | `#2B3A67` | `#3B4C86` |
| shadow tint | `rgba(40,25,10,.22–.26)` | `rgba(0,0,0,.45)` |

- **Layout:** compose in horizontal bands, like a diorama (sky, hills, ground, foreground). Text cards are paper pieces at depth 2, rotated −1°..1°.
- **Radius:** none in CSS. Corners come from the cut path.
- **Spacing:** chunky, with 24–40 px gaps. Overlap is welcome: pieces should tuck under one another by 8–20 px rather than sit in a grid.

### Motion character

- **Timing:** stepped, 12 fps for idle and character motion. Under the steps, the kit's springs still drive press feedback and parallax, because the plan's global rule keeps press feedback.
- **On load:** pieces drop in from 12–20 px above, back to front, 80 ms apart. Each lands on a hard stop with one frame of squash: scale y 0.97, then 1.
- **On press:** the piece lifts one depth level (the shadow grows) and scales to 0.98.
- **On scroll:** band parallax by depth. Characters on pins rock one beat when they enter.
- **Reduced motion:** no steps, no jitter and no parallax. Shadows and edges remain.

### Looks fake when…

1. Pieces have a CSS `border-radius` or perfectly smooth vector edges. They look like rounded cards in craft colours.
2. Shadows are large and diffuse (blur over 12 px, or offset straight down like material elevation), or every layer casts the same shadow whatever its depth.
3. Fills have gradients or glossy highlights inside a piece, or the paper has no grain at all, so it looks like flat vector clipart.
4. Motion glides at 60 fps on eased springs, with no stepping or jitter, so it looks like After Effects keyframes, not hands.
5. Torn edges are a symmetric zig-zag pattern (the same tooth repeated), or the same seed is visible on every piece.
6. Bonus: drop-shadowed text set directly on the ground with no paper piece behind it.

### Suits / doesn't

Paper suits stories for children and families, fables, how-nature-works explainers, recipes and crafts, education, small-business and community pages, and gentle step-by-step processes, where warmth and handmade honesty help.

It suits poorly when the data is dense (tables, many-series charts, monitors) or the subject is precise, technical or grave, such as medicine, finance or disasters. Its playfulness trivialises those, and hand jitter fights legibility. It can still frame a single chart, as a cut-paper bar chart, when the numbers are few.

---

## 3. Low-Poly Neon 3D

Sources: synthwave and outrun design write-ups, three.js synthwave scene breakdowns, and low-poly and flat-shaded illustration practice.

**Character:** dusk-to-night, a deep purple void, faceted forms with flat-shaded triangles, glowing tubes and edges, and a perspective grid racing to a low horizon with a banded sun. The glow is the point, and the geometry is deliberately coarse.

### Traits

| # | Trait (what you can check) | Produced by | Key values |
|---|---|---|---|
| N1 | **Visible facets.** Every solid shows flat triangles. You can count faces, and each face has one tone. Smooth normals are absent. | **`LowPoly`** (`flatShading`, low segment counts), **`Toon`** | icosphere detail 0–1, cylinder 6–8 radial segments, terrain 24–48 segments with vertex noise ±0.3. `Toon steps` 3, with dark facets near `#1A0B33`. |
| N2 | **Neon tubes and edges that really glow.** Emissive lines (outlines, rings, wire edges) have a bright, near-white core and a coloured halo that spills 6–20 px onto the dark around them. | **`Neon`**, **`Bloom`** (or halo fallback, per verdict a), drei `Edges` | emissive intensity 2–4 (tone-mapped). Core lightened toward `#FFFFFF` at 70%. Bloom threshold 0.6–0.8, strength 0.8–1.4, radius 0.6. |
| N3 | **Horizon grid floor.** A perspective grid recedes to a low horizon (at 35–45% of the stage height) and fades into fog. Lines brighten toward the camera, and it scrolls toward the viewer. | **`NeonGrid`** | cell 1 unit, line width ~0.03, magenta `#FF2BD6`, fog from 8 to 40 units to bg colour, scroll speed 0.5–1 cell/s |
| N4 | **Banded sun or moon disc** on the horizon. A vertical gradient (yellow to pink to violet) is cut by horizontal gaps that widen toward the bottom. | *(proposed)* **`SynthSun`** | gradient `#FFD319` → `#FF2975` → `#8C1EFF`; 6–9 gaps from 2% to 9% of the radius; sits half below the horizon |
| N5 | **Dusk sky and void.** A vertical gradient runs from near-black violet at the top to magenta haze at the horizon, with sparse point stars. There are no clouds and no photo sky. | `Scene` background + fog, *(proposed)* `SynthSun` includes sky | top `#0B0221`, horizon `#3A0A5E` → `#FF2975` at 15% opacity; stars at 0.5–1.5 px, ≤ 120 |
| N6 | **Silhouette mountains.** Low-poly ridges in near-black, with neon rim lines along their crests, frame the horizon. | **`LowPoly`** mesh + **`Neon`** edge | ridge fill `#120327`, crest line cyan `#00F0FF` |
| N7 | **Neon type in the HTML layer.** Headlines glow like tubes, with layered text-shadows, and use a tube or retro-display face. Body text stays crisp, with no glow. | *(proposed)* **`NeonText`** | `text-shadow: 0 0 2px #fff, 0 0 6px C, 0 0 14px C, 0 0 28px C`; colour is a lightened version of the tube colour |
| N8 | **Slow camera glide.** The camera drifts forward and down over the grid, or orbits ≤ 10° on pointer. Things hover and spin slowly on one axis. | `Scene` camera + `useFrame` | hover 0.1 units at 0.3 Hz; spin 0.2 rad/s; pointer tilt ±6° on `SPRINGS.gentle` |

### Type, colour, layout

- **Fonts:**
  1. `Tilt Neon` (display) with `Exo 2` and `Share Tech Mono`.
  2. `Audiowide` with `Space Grotesk` and `JetBrains Mono`.
  3. `Monoton`, hero word only (it is an outline tube face), with `Michroma` for labels and `Inter` for body.

  Uppercase headings take letter-spacing of +0.08 to +0.15em.

| Role | Dark stage (night) | Light stage (daylight vaporwave) |
|---|---|---|
| bg top / horizon | `#0B0221` / `#3A0A5E` | `#F3E8FF` / `#FFD6EC` |
| facet dark / light | `#1A0B33` / `#3D1A6E` | `#C9B6E8` / `#EEE4FF` |
| tube 1 (magenta) | `#FF2BD6` | `#D0109C` |
| tube 2 (cyan) | `#00F0FF` | `#0093B0` |
| sun | `#FFD319` → `#FF2975` → `#8C1EFF` | `#FFB000` → `#FF4F8B` → `#A43BFF` |
| ink / ink-2 | `#F5E9FF` / `#B9A3D9` | `#1A0B33` / `#5B4780` |

On the light stage, glow turns into a coloured halo and a deeper saturated tube, never a white haze. Bloom strength drops to about 0.4.

- **Layout:** the scene owns the stage (`Stage` with `display: "hero"`). Text panels sit top-left or top-right, above the horizon, never over the sun.
- **Edges:** radius is 0 to 4 px. Panels are dark glass with a 1 px neon border at 40% opacity.

### Motion character

- **Timing:** continuous at 60 fps, with smooth `useFrame` loops for grid scroll, hover and spin. The HTML controls use the kit springs.
- **On load:** the grid draws in from the horizon toward the camera over 0.8 s. Then the sun rises 10% while the tubes "strike", flickering on in 2–3 quick pulses over 300 ms.
- **On press:** the tube brightens (intensity × 1.5) and scales to 0.97.
- **On scroll:** the camera dollies along the grid (`useScroll`, `span`).
- **Reduced motion:** a static frame with no grid scroll and no flicker. The glow remains.

### Looks fake when…

1. Lines are just coloured with no halo, or the "glow" is a uniform CSS `box-shadow` blur around rectangles. There is no bright core.
2. Meshes are smooth-shaded spheres and toruses with highlights (default `MeshStandardMaterial`). You cannot count facets.
3. The grid has no perspective or no fade: it ends hard, or it is a flat 2D lattice on the page background.
4. The palette is right but the background is flat `#0B0B0F` with purple accents. That is the default dark page recoloured: no horizon, no sky gradient, no sun.
5. Glow is applied to body text and to every element at once, so it smears and drops contrast below 4.5:1.
6. Bonus: chrome text, palm trees and VHS tracking lines stacked on top of each other, a cliché pile with no hierarchy.

### Suits / doesn't

Neon suits music and audio, games and esports, retro computing, night-time and city subjects, energy and electricity, space-adjacent "journeys", event and launch hero pages, and anything that benefits from spectacle and a single strong 3D moment.

It suits poorly for long reading, dense data, health, children under about 8 and anything sober or precise, where the glow and dark void tire the eye. It is also a poor fit on weak devices or with WebGL off: the 2D fallback must still look like the style, but the style loses most of its force there.

---

## 4. Silent Film

Sources: intertitle history (from plain line-bordered white-on-black cards to Art Nouveau and Art Deco frames painted by sign artists), the deco display faces of 1920s lettering handbooks and their revivals, silent-era frame rates (shot at 16–20 fps, often projected faster), multi-blade shutter flicker, tinting and toning practice, and the iris transition.

**Character:** a projected image in a 4:3 gate, monochrome silver or toned. It is alive with gate weave, exposure flicker, dust and scratches. Words arrive as framed intertitle cards that hold the screen alone. Motion is slightly fast and stepped.

### Traits

| # | Trait (what you can check) | Produced by | Key values |
|---|---|---|---|
| S1 | **Intertitle cards.** Light lettering on black, centred, with a thin line border inset 4–6% (or a deco or nouveau frame with corner ornaments). The card fills the gate and has no other content. | **`TitleCard frame="plain"\|"deco"\|"ornate"`** | border 1.5–2 px plus an inner hairline 0.5 px, 8 px apart. Text max 18 words per card, 60% of the gate width. Optional small studio-style monogram at the bottom centre (generic, invented). |
| S2 | **The gate: 4:3 frame with soft rounded corners and vignette.** The picture area is ~1.33:1, its corners rounded 2–4% by the projector gate. Edges fall off 25–40% darker. | **`Film`** *(proposed `aspect` prop)* | aspect 4/3 (1.37 optional); vignette radial, ending at 60% opacity black; corner radius 3% |
| S3 | **Gate weave.** The whole frame shifts a fraction each frame, mostly vertically, and never smoothly. | **`Film weave`** via **`useStepped(18)`** | ±0.5–1.5 px y, ±0.3 px x per frame; occasional 3–4 px "jump" every 4–8 s |
| S4 | **Exposure flicker.** Brightness pulses per frame: small, irregular and never a smooth sine. | **`Film flicker`** | brightness 0.94–1.04 per frame; an occasional dip to 0.88 for one frame. Text contrast held ≥ 4.5:1. |
| S5 | **Dust, hairs and scratches.** Single-frame specks (white on negative-damage, dark on print-damage), a hair that lingers 2–6 frames, and a vertical scratch line that wanders slowly across. | **`Film`** overlay (Canvas 2D or SVG per verdict b) + **`Grain`** | 0–3 specks per frame, 1–4 px. Scratch 1 px at 20–35% opacity, x drifting ±20 px over 2 s, present ~30% of the time. Grain mono at 0.06–0.08. |
| S6 | **Tint or tone, never a "sepia filter".** Monochrome first, then a tint (colour in the highlights, as when the base is dyed: amber for interiors and day, blue for night, rose for romance, green for the uncanny) or a tone (colour in the shadows: sepia-brown). Blacks stay deep. | **`Film tint="silver"\|"sepia"\|"cyan"`** *(proposed: add `"amber"` and `"rose"`)* | silver: desaturate 100%, contrast 1.15. Sepia tone: shadows `#2B1D10`, highlights `#F1E3C6`. Blue tint: multiply `#2F4E7A` at ~45%. Amber: `#D9A441`. |
| S7 | **Iris transitions.** Scenes open and close through a soft-edged circle (or a rectangle), sometimes off-centre on the subject, to and from black. | **`Iris`** | edge feather 2–4% of the radius; duration 0.8–1.2 s, stepped at 18 fps; same path in and out |
| S8 | **Undercranked, stepped motion.** Anything that moves inside the frame steps at 16–18 fps and plays ~1.2× fast. Cuts are hard; there are no cross-fades except fades to black. | **`useStepped(18)`** | fps 18; reveals cut in, or fade through black over 6–9 frames |

### Type, colour, layout

- **Fonts:**
  1. `Limelight` (deco display) with `Old Standard TT` (body).
  2. `Cinzel` with `Cormorant Garamond`.
  3. `Poiret One`, titles only and weight compensated (it is thin, so set it large with a 0.5 px light text-stroke), with `Libre Caslon Text`.

  Optional: `IM Fell English` for an older, 1910s printed feel. Avoid brush scripts and Western wood-type: modern "silent film" pastiches use them, real 1920s cards did not.

| Role | Dark stage (projected) | Light stage (lobby card / programme print) |
|---|---|---|
| bg | `#0A0908` | `#EDE3CC` |
| ink (card lettering) | `#ECE6D6` | `#1B1712` |
| ink-2 | `#9C968A` | `#5E5242` |
| rule / frame | `#CFC7B2` | `#6B5A3E` |
| tone: sepia | shadows `#2B1D10`, highlights `#F1E3C6` | same, printed |
| tints | amber `#D9A441`, night `#2F4E7A`, rose `#B5656B`, uncanny `#5C7A4F` | as accents only (a tinted band or a rule) |

- **Layout:** compose in a centred 4:3 gate with black surround, the screen inside the page. Body sections alternate picture, then intertitle card, then picture.
- **Spacing:** generous, with the text centred and set in lines of 6–10 words.
- **Radius:** none, except the gate's soft corners. Ornament comes from rules and corner marks, never from a CSS radius.

### Motion character

- **Timing:** stepped at 18 fps for weave, flicker, dust and in-frame motion. Interactive controls (outside the gate, or as plain "projectionist" controls) still use the kit springs and `Press`.
- **On load:** start on black. A fade up over 8 frames with a flicker burst, or an iris open, reveals the first title card. It holds about 3 s per 10 words when auto-advancing.
- **On press:** an instant cut to the next card. The control itself gets `Press`.
- **On scroll:** a card change per step (story); the gate stays fixed and the content cuts.
- **Reduced motion:** weave, flicker, dust and scratches stop. Vignette, tint, grain (static) and frames remain.

### Looks fake when…

1. The whole page is a sepia CSS filter over a modern layout (sans-serif UI and rounded cards), with no 4:3 gate, no vignette and no black surround.
2. The grain is static or TV snow: it doesn't change per frame, or it is coloured RGB noise, or it is so strong (over 0.1) that it reads as video static.
3. Flicker and weave move smoothly at 60 fps (sine wobble), or every element weaves separately instead of the whole frame together.
4. Title cards use a Western wood-type or brush-script face, have no border, or contain several paragraphs and UI buttons.
5. Scratches are perfectly straight full-height lines that never move, or the same dust pattern repeats in a visible loop of under 2 s.
6. Bonus: a "3-2-1 countdown leader" and a projector-noise visual on every section. Once, as the opening, at most.

### Suits / doesn't

Silent Film suits history and biography, early cinema and technology origins, period stories (1890s–1930s), slapstick or comic step-by-step explainers, mysteries and "chapter" narratives, quotes and testimony, and anything told best as a sequence of short title cards.

It suits poorly for live data and monitors, colour-dependent charts (it is monochrome by nature), long-form reading (the cards cap the words), modern products and anything needing calm stillness. The flicker and weave would also be wrong for medical, safety or accessibility-critical content.

---

## Proposed changes to the plan

| Task | Change | Why |
|---|---|---|
| 2 (effects) | `useStepped` jitter used by `Cutout` via a `jitter` prop (or a `<Stepped>` wrapper that applies jitter to children) | P7: stop-motion needs per-piece hand jitter, and every builder re-deriving it from the hook will drift |
| 4 (paper) | `Cutout edge="torn"` draws a **1–3 px lighter fibre fringe**; shadows sum when layers stack | P1 and P2 are the two traits that most separate paper from rounded cards |
| 5 (neon) | Add **`SynthSun`** (banded sun disc and dusk sky gradient) | N4 and N5: without a horizon sun and sky, neon reads as "dark page recoloured" (failure 4) |
| 5 (neon) | Add **`NeonText`** (HTML tube-glow heading) | N7: headlines live in the HTML layer, outside the canvas, and Bloom can't reach them; builders will otherwise hand-roll a weak single `text-shadow` |
| 5 (neon) | The 2D fallback renders a CSS grid, sun and sky still image, not a notice | Review Focus 3 asks for a styled fallback; it must still pass "looks like the style" |
| 6 (film) | `Film` gets an `aspect` prop (default 4/3) with gate corners; `tint` adds `"amber"` and `"rose"` | S2 and S6: the gate is what separates projected film from a sepia filter; real tints are amber, blue, rose and green, not just sepia |

---

## Sources

The sources below were consulted for technique and traits. No asset or composition was copied from them.

**Fluid**
- Apple, *Designing Fluid Interfaces* (WWDC 2018).
- Apple, *The Details of UI Typography* (WWDC 2020).
- Apple Human Interface Guidelines: Materials, Typography and Motion (developer.apple.com/design/human-interface-guidelines).
- emilkowalski/skills, `skills/apple-design/SKILL.md` (github.com/emilkowalski/skills).

**Paper Cut-out**
- Cutout animation (wikipedia.org/wiki/Cutout_animation).
- NFB blog, *Animation Techniques: Cut-Out* (blog.nfb.ca/blog/2018/06/14/animation-techniques-cutout/).
- Animation Obsessive, *Magic Paper* (animationobsessive.substack.com/p/magic-paper).
- Adobe, *Cut-out animation* (adobe.com/uk/creativecloud/animation/discover/cut-out-animation.html).
- *Create a Paper Cut-Out Animation with After Effects* (medium.com/@MilesOfRoses).

**Low-Poly Neon 3D**
- *Outrun: the aesthetic deconstructed* (medium.com/@cywjoel).
- *Synthwave scene: my coolest three.js project yet* (betterprogramming.pub).
- daisyUI trends, *Synthwave / Outrun* (trends.daisyui.com/trend/synthwave-outrun/).

**Silent Film**
- Smashing Magazine, *The Art of Film Title Design Throughout Cinema History* (2010).
- Art of the Title, *The Cabinet of Dr. Caligari* (artofthetitle.com).
- FontShop font lists for silent movies, by Yves Peters and Noah Nazir (myfonts.com).
- silentfilmmusic.com, *Intertitles for today*.
- David Bordwell's blog, *Silent frame rates and DCP*, a guest essay by Nicola Mazzanti (davidbordwell.net/blog/?p=32478).
- Wikipedia, *Intertitle*.
