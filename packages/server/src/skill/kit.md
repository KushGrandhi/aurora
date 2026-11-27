# aurora/kit

House-style building blocks for a `design`. **Assemble these instead of drawing from scratch:** they already have aurora's light, depth, motion and tokens, so what you build looks finished. Import from `"aurora/kit"`. For 3D you also use `@react-three/fiber` (`useFrame`) and plain three.js elements (`<mesh>`, `<cylinderGeometry>`, `<group>`).

`examples/mechanism.md` uses almost all of them. Start there. `examples/elements.md` shows every style part (Fluid, paper, neon, film, effects) live.

## Layout

| Export | Use |
|---|---|
| `Stage` | `<Stage scene={<Scene>…</Scene>}>panels…</Stage>`: a full-bleed stage. The scene fills it on a soft backdrop; children float on top. Fills the screen in a `hero` or `page`. |
| `Panel` | `<Panel at="top-right">…</Panel>`: text floating on the stage with **no box**: plain type kept readable by a soft halo. `glass` gives a frosted panel; use it only for dense controls (`<Panel at="bottom" glass><ControlBar …/></Panel>`). `at`: `top-left`, `top-right`, `bottom`, `bottom-left`, `bottom-right`. On phones panels stack. Use **at most three**. In a `hero` the screen already shows the view's title and summary on the left: don't repeat a title in the design; panels hold what changes (the part being followed, live numbers, controls). |
| `Stat` | `<Stat label="Revenue" value="$98,491" note="all regions" />`: a headline number as large type, no tile. Put one or two in a `Panel`, never a grid of boxes. |
| `Reveal` | `<Reveal delay={0.1}>…</Reveal>`: fades and lifts content in once. |
| `Stagger` | `<Stagger>{a}{b}{c}</Stagger>`: reveals children one after another. Use it once, for the opening; that is the page's one orchestrated motion moment. |

## 3D

| Export | Use |
|---|---|
| `Scene` | `<Scene camera={[x, y, z]} target={[x, y, z]}>meshes…</Scene>`: a lit, shadowed 3D scene with studio reflections, a soft contact shadow under your objects, drag to turn, scroll to zoom and a slow auto-rotate. It fills its parent. If WebGL is off it shows a tidy notice instead. |
| `Metal` | `<mesh><cylinderGeometry /><Metal tone="steel" /></mesh>`: polished metal. `tone`: `steel`, `dark`, `brass`, `aluminium`; `rough` 0..1. For moving mechanical parts. |
| `Glass` | `<Glass opacity={0.12} />`: clear glass. For walls and casings you need to see through: cylinders, chambers, a heart wall, a pipe. |
| `Glow` | `<Glow color="--bad" intensity={0.8} />`: a glowing, see-through fill. For what is hot, live or flowing: burning gas, blood, current, fluid. `color` is a token name; `intensity` 0..1. |
| `Paint` | `<Paint color="--accent" />`: a glossy painted surface. For the one part that should draw the eye. |
| `Label` | `<Label at={[x, y, z]} side="left">piston</Label>`: a dot, a leader line and plain text pinned to a point, set off so it never sits on a moving part. Label four to six parts, not everything. |
| `useFocus` | `const [focus, setFocus] = useFocus()`: linked focus with the rest of the view. `onPointerOver={() => setFocus("West")}`, `onPointerOut={() => setFocus(null)}` on a mesh, and light the part up when `focus === "West"`. Hovering West in a chart or table below then lights the same part. |
| `useStory` | `const s = useStory()`: in a `story` section, `{ index, state }` of the step being read (`state` is the step's `story.state`), else null. Drive the scene from it: freeze the engine at `state.phase`, light the valve the step talks about. |
| `useScroll` | `const s = useScroll()`: scroll as a live value, eased every frame. **Read it inside `useFrame` or an animation loop, never as React state.** `s.progress` 0..1 through the page; in a story `s.position` is where the reader is between steps (1.37 = 37% of the way from step 1 to step 2), `s.index`, `s.count`. With reduced motion it snaps to steps; `useScroll({ motion: "always" })` only for motion that is the point. |
| `span` | `span(s.position, 1, 2)`: 0..1, how far from step 1 to step 2 (clamped). Keyframe with it: `useFrame(() => cam.position.lerpVectors(a, b, span(s.position, 1, 2)))`. |
| `useScrub` | `useScrub(tl)`: scrubs a GSAP timeline with scroll (the story from first step to last, or the page); `useScrub(tl, (s) => span(s.position, 2, 3))` plays it between steps 2 and 3. |
| `useScrollStep` | `const step = useScrollStep()`: the story step being read, as React state, for text and labels. |
| `useParam` | `const rpm = useParam<number>("rpm")`: the current value of a view param, e.g. a number the reader drags in the prose (`{{rpm}}`). |
| `useToken` | `const c = useToken("--s1")`: a three.js Color that follows the theme, for materials you write yourself. |

## Time and controls

| Export | Use |
|---|---|
| `useClock` | `const clock = useClock({ speed: 120, period: 720 })`: time that advances `speed` units per second and wraps at `period`. `clock.t` is React state (20 updates a second): use it for text and colours. Inside `useFrame`, read `clock.ref.current` for smooth motion. Also `clock.playing`, `setPlaying`, `speed`, `setSpeed`, `step(by)`. |
| `ControlBar` | `<ControlBar clock={clock} onStep={…} stepLabel="Next firing">chips…</ControlBar>`: play/pause, a step button, a Slow/Normal/Fast switch and room for your own chips. Put it in `<Panel at="bottom">`. |
| `Scrubber` | `<Scrubber clock={clock} marks={[{ at: 180, label: "Ignition" }]} />`: a timeline for a clock with a `period`. Drag to scrub (it pauses while held), click a mark to jump to that moment, arrow keys nudge. Mark the moments the explanation is about. Put it above the `ControlBar`. |
| `Grab` | `<Grab clock={clock} rate={1.5}><Crank /></Grab>`: makes a part something the reader takes hold of. Dragging it sideways moves time (`rate` units per pixel; `axis="y"` for up/down), so turning the crank by hand turns the engine. The scene stops orbiting while held. |
| `PhaseDial` | `<PhaseDial phases={[{ name, color: "--s1" }, …]} value={0.4} />`: where something is in a repeating cycle (strokes, heartbeat phases, seasons). `value` 0..1 through the whole cycle. |
| `Legend` | `<Legend items={[{ name, color, active, onClick }]} />`: coloured keys; with `onClick` they become selectors. |

## Fluid motion (optional)

Physical, interruptible motion for designs that are meant to be touched. None of it is required: the parts above already move well. Reach for these when the reader throws, presses or summons something.

| Export | Use |
|---|---|
| `Draggable` | `<Draggable snaps={[0, 200, 400]} bounds={[0, 400]} onSettle={(v) => …}>…</Draggable>`: something the reader can throw. It follows the pointer, rubber-bands past `bounds`, and on release coasts to where its momentum carries it (the nearest of `snaps`, if given) on a spring. Press it again mid-flight to catch it. `axis="y"` for up/down; `onSettle` gets the resting offset in px. It captures the pointer, so put buttons and other controls outside it, not inside. |
| `Press` | `<Press><button>…</button></Press>`: shrinks the moment it is pressed (`scale`, default 0.97), on a snappy spring. |
| `Materialize` | `<Materialize show={open}>…</Materialize>`: brings content in and out along the same path: fade, a slight grow and an 8px blur clearing. |
| `Pane` | `<Pane level="regular" className="rounded-2xl p-4">…</Pane>`: a frosted material that blurs what is behind it. `level`: `thin`, `regular`, `thick`. Solid when the reader asks for less transparency. |
| `useFluid` | `const { reduced, spring } = useFluid()`: `transition={spring("snappy")}` for your own `motion` elements; under reduced motion it is instant. Presets: `default`, `momentum`, `snappy`, `gentle` (also `SPRINGS`). |

## Fluid elements (the default look)

Apple-style pieces for tool, settings and product pages, built on the parts above (each one live in `examples/elements-fluid.md`). They respond on pointer-down, animate on springs from wherever they are, and bounce only when thrown. Calm by default: one accent for things you can press, material instead of boxes, and nothing moves unless someone touched it.

| Export | Use |
|---|---|
| `Display` | `<Display size="hero">Sound, shaped around you.</Display>`: type with size-specific tracking and line height. `size`: `hero` (40px on a phone, 56px from ~670px wide, up to 80px; −0.03em, h1), `title` (h2), `headline` (h3), `body` (17px), `caption` (13px, +0.01em); `as` overrides the tag; `className` overrides colour and spacing. Headings wrap balanced. Use it for every heading so big type never looks loose. |
| `Segmented` | `<Segmented value={v} onChange={setV} options={[{ value: "day", label: "Day" }, …]} label="Range" />`: two to five choices; the raised thumb slides under the choice on a spring. Arrow keys move it. |
| `Toggle` | `<Toggle label="Wi-Fi" on={on} onChange={setOn} />`: a full-width row with its label and a switch. Click, Space, or drag the knob (it follows the pointer). Stack them in a `Card` for a settings group. |
| `Card` | `<Card className="p-6">…</Card>`: a rounded material card (blur, bright top edge, soft shadow, no border). With `onPress` it is a button: lifts on hover, gives on pointer-down, Enter or Space presses it. Don't nest other controls in a pressable card. |
| `Counter` | `<Counter value={n} format={(n) => n + "%"} />`: digits roll to the new value, in tabular figures so the width holds. It takes the font and size around it. |
| `Sheet` | `<Sheet open={open} onClose={() => setOpen(false)} detents={[0.5, 0.92]}>…</Sheet>`: a bottom sheet over the part of the design the reader can see. Rises from the bottom and leaves the same way; drag it by the top, flick it to a detent (fractions of the visible height), throw it down or press Esc to close. Focus is trapped inside and returns to the opener. Give the design room for it (about 500px tall or more). |

`Surface kind="mesh"` is their background: a soft colour field from the accent and the second and third series colours, drifting slowly and fading into the page. Put it behind the opening, not behind every section.

## Texture and stepped time (optional)

Shared effects for a hand-made or projected-film look. Use them when the style calls for it, not as decoration on every page. Live in `examples/elements-effects.md`.

| Export | Use |
|---|---|
| `useStepped` | `const { frame, t, jitter } = useStepped(12, { jitter: 0.5 })`: time that ticks at a frame rate instead of gliding (12 fps is stop-motion "on twos", 18 is old film). `frame` counts ticks, `t` is seconds. `jitter(seed)` gives `[dx, dy, rot]` (px, px, degrees) that holds for one frame and changes on the next, so a piece looks re-placed by hand: `const [dx, dy, r] = jitter(i)` then `transform: translate(${dx}px, ${dy}px) rotate(${r}deg)`. Use a different seed per piece. Every `useStepped` at the same fps ticks together. Paused, with zero jitter, under reduced motion. |
| `Boil` | `<Boil amount={1.5}><svg>…</svg></Boil>`: hand-drawn line boil, the lines wobble as if redrawn each frame (`fps`, default 12). `amount` is the wobble in px. **Small things only** (an illustration, an icon, a heading): it re-rasterises what it wraps on every frame, so never wrap a section, a chart or the page. Still under reduced motion. |
| `Grain` | `<Grain tone="warm" />` anywhere in the design: soft film grain over the whole page, re-drawn at 18 fps. One canvas however many you add (the last one sets the options). `opacity` default 0.05, capped at 0.08; `tone`: `warm`, `cool`, `mono`. It never takes clicks. A still frame under reduced motion. |

## Paper cut-out (optional)

Flat hand-cut shapes layered at real depth, for stories, fables, how-nature-works explainers, crafts and education (live in `examples/elements-paper.md`). Not for dense data or grave subjects. Use a craft palette of 4–6 flat colours on a kraft (`#EFE6D2`) or night-card (`#1E2433`) ground, with `Surface kind="paper"` behind it, and a chunky display face (Fraunces 800, Bagel Fat One, Baloo 2) with Nunito for reading.

| Export | Use |
|---|---|
| `Cutout` | `<Cutout color="#E8553D" edge="torn" seed={3} depth={2}>…</Cutout>`: a piece of paper. `edge`: `torn` (jagged, with a pale fibre core showing at the tear), `cut` (scissor strokes) or `deckle` (soft hand-made edge). `depth` 0–3 gives a short contact shadow that grows with the depth (0 lies flat). Every piece carries the page's one fibre texture. Size it like a div (`style={{ width, height }}` or by its content). Children stay real text, clipped by the edge and padded clear of it (`style={{ "--kit-cut-pad": "8px 14px" }}` changes the padding). Give each piece its own `seed`, so no two tears match. `shape="round"` cuts a hand-cut circle or ellipse for suns, heads and wheels. `jitter` re-places it by hand 12 times a second (stop-motion idle). Tilt pieces with `style={{ rotate: "-1deg" }}` (a `transform` of your own also works; `jitter` adds to it). Long words and links wrap inside the padding. Keep buttons, inputs and links inside the padding too, so their focus rings are not clipped by the edge. Never add `border-radius` or gradients: the corners come from the cut. |
| `PaperStack` | `<PaperStack parallax="pointer">…cutouts…</PaperStack>`: stacks its Cutouts by `depth` (higher in front) like a multiplane rig. `parallax`: `pointer` (layers slide opposite the pointer, the front ones more), `scroll`, or `none`. Only top-level pieces move; their children ride along. Position the layers yourself (absolute bands: sky, far hills, near hills, ground, overlapping by 8–20 px and tilted a degree or three). Still under reduced motion. |
| `Pin` | `<Cutout …><Pin at={["86%", "14%"]} angle={a}><Cutout … style={{ position: "absolute", left: -10, top: -10, width: 20, height: 70 }} /></Pin></Cutout>`: a brad at the joint; the limb inside rotates around it by `angle` degrees, so puppets swing their arms instead of bending. Place the limb with its joint at the pin (negative `left`/`top`). A new `angle` is reached in held 12 fps steps that land hard; keep swings within about ±25° per beat. Limbs may hang outside the piece they are pinned to, but only when the `Pin` is a direct child of the `Cutout`: a Pin inside a Fragment, a wrapper or your own component is clipped with the rest of the content. |
| `edgePath` | `edgePath(w, h, seed, edge)`: the outline as SVG path data in px, for drawing your own cut shape (a cut-paper bar, a sign). |

Body text sits on a plain paper piece (`#FBF7EE`), never straight on a busy layer. Set the headline one word per `Cutout`, each on its own colour and tilted −2°..2°.

## Low-poly neon (optional)

Synthwave at dusk: a violet void, faceted solids, glowing tubes and a grid racing to a banded sun (live in `examples/elements-neon.md`). For music, games, retro computing, night and city subjects, launches and one strong 3D moment. Not for long reading, dense data or sober subjects. Use the `Scene` parts below with `autoRotate={false} shadows={false}` and a low camera (`camera={[0, 1.6, 9]} target={[0, 1, 0]}` puts the horizon at about 40% of the height). Night on the dark stage, daylight vaporwave on the light one: every part follows the theme.

| Export | Use |
|---|---|
| `SynthSun` | `<SynthSun />`: the dusk sky (near-black violet to a magenta haze, sparse stars) and a big banded sun half sunk in the horizon. It rises a little on load. `size` scales the sun. |
| `NeonGrid` | `<NeonGrid color="#FF2BD6" fade={40} />`: the horizon grid floor. Lines brighten toward the camera, scroll toward the viewer and fade into the haze by `fade` units; it draws in from the horizon on load and fogs distant scenery into the same haze. |
| `Neon` | `<mesh><tubeGeometry args={[curve, 200, 0.04, 8]} /><Neon color="#00F0FF" /></mesh>`: a neon tube or edge (rings, crests, outlines). `intensity` 0..2. Only glows with `Bloom` in the scene. Keep tubes thin (radius 0.02–0.06). |
| `Bloom` | `<Bloom />` once inside the `Scene`: the glow. Only neon blooms; facets, metal and paint keep their usual look. It caps the pixel ratio at 1.5 and falls back to a cheaper halo by itself on slow devices. `strength` default 1.4. |
| `Toon` | `<Toon color="#3D1A6E" steps={3} />`: cel shading in flat bands, one tone per facet. The material for solids next to the neon (dark facets near `#1A0B33`–`#3D1A6E`). |
| `LowPoly` | `<LowPoly jitter={0.08}>meshes…</LowPoly>`: flat-shades every mesh inside so you can count its faces; `jitter` roughens the vertices. Use low segment counts (icosahedron detail 0–1, cylinders 6–8 sides, terrain 24–48). `backdrop` marks scenery (mountains on the horizon) so it does not count as the model panels must avoid. |
| `NeonText` | `<NeonText as="h1" color="#FF2BD6">Night drive</NeonText>`: a headline that glows like a tube (white core, coloured halo), uppercase and tracked open. One headline only; body text stays crisp, never glowing. |

**Light stage.** In the light theme the same parts turn to daylight vaporwave: a pale lilac-to-pink sky with no stars, a gold-to-violet sun, deep magenta grid lines on a pale floor. Tubes keep the colour you give them (pick the deep ones: `#D0109C`, `#0093B0`) with a soft coloured halo instead of bloom, never a white haze. `NeonText` darkens its ink toward violet so it reads at 4.5:1 or better.

Without WebGL a scene holding these parts shows a still picture of the same horizon (sky, sun, ridge, grid) instead of a notice. Put text panels top-left or top-right above the horizon, never over the sun. Keep the ridge crest below the headline: no tube crosses text (a tube over a panel is reported, even inside `LowPoly backdrop`). Body copy goes on a glass panel: `rgba(11,2,33,.66)` at night, `rgba(243,232,255,.72)` by day, blur, 1px tube-coloured border at 40%, radius 0–4px. Fonts, if available: `Audiowide` or `Tilt Neon` for display, `Space Grotesk` or `Exo 2` for text; otherwise aurora's own Hanken Grotesk, which is always installed, tracked open in uppercase for the display line.

## Silent film (optional)

A projected picture in a 4:3 gate: monochrome silver or toned, alive with gate weave, exposure flicker, dust and scratches, with words on framed intertitle cards (live in `examples/elements-film.md`). For history and biography, early technology, period stories (1890s–1930s), slapstick step-by-step explainers and chapter narratives. Not for live data, colour-dependent charts, long reading, or medical and safety content (the flicker would be wrong).

| Export | Use |
|---|---|
| `Film` | `<Film tint="sepia">…picture or card…</Film>`: the projector over its children. A 4:3 gate with soft corners on a black surround (`aspect="full"` drops the 4:3 box; the gate grows rather than clipping long content); the whole gate weaves in held 18 fps steps (`weave` px, default 1, max 3); exposure flickers 0.94–1.04 with a rare dip to 0.88 (`flicker` 0–1 scales it); vignette, grain, single-frame dust, lingering hairs and a wandering scratch. `tint`: `silver` (default), `sepia` (brown shadows), `cyan` (night blue), `amber` (day, interiors), `rose` (romance). All of it draws into the page's one grain canvas, so a page with many Films still has one. Film brings its own grain inside the gate; with a page `<Grain>` it leaves the grain to that one (never both: two grains read as video static). Still under reduced motion: vignette, tint and grain stay. |
| `TitleCard` | `<Film><TitleCard frame="deco">Before the railway, every town kept its own noon.</TitleCard></Film>`: an intertitle. Light lettering on black, centred, in a frame drawn from its size: `plain` (rule plus hairline), `deco` (stepped corners, sunburst) or `ornate` (nouveau curls). Real, selectable text. At most 18 words per card, nothing else on it (no buttons). It wraps and grows on a phone. |
| `Iris` | `<Iris open={open} at={["50%", "40%"]} onSettle={(o) => …}>scene</Iris>`: an iris in or out through a soft-edged circle to black, in held 18 fps steps over a second; closing and opening take the same path. From the moment it starts to close, its content is inert (out of the tab order). Swap the scene in `onSettle(false)`, then open again. Instant under reduced motion. |

Compose a centred column of gates (max about 760 px wide), alternating picture, intertitle, picture. Pictures are your own SVG drawings in greys (the tint grades them), filling a `position: relative; aspect-ratio: 4/3` box. Keep text on the scene at 7:1 or better at rest so the flicker never takes it below 4.5:1 (TitleCard is about 13:1). Anything that moves inside the frame steps with `useStepped(18)`; cuts are hard, with no cross-fades. Controls sit outside the gate as plain projectionist buttons in `Press`. On the light stage the page around the screens becomes a printed programme (`#EDE3CC`, ink `#1B1712`); the screens stay dark. Fonts, if available: `Cinzel` or `Limelight` for display with `Old Standard TT` or `Cormorant Garamond` for text; otherwise Newsreader, which is always installed (TitleCard uses it when the view names no display face). Never use wood-type or brush scripts, and never a sepia filter over a modern layout.

`Reveal` and `Stagger` take `spring` (`<Reveal spring>` or `spring="gentle"`) to enter on a spring instead of the usual tween. `Grab` takes `momentum` so a thrown part keeps turning time for a moment before it settles.

## The pattern

```tsx
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Stage, Scene, Panel, Stat, ControlBar, Metal, Glass, Glow, Label, useClock } from "aurora/kit";

function Piston({ clock }) {
  const ref = useRef(null);
  useFrame(() => { ref.current.position.y = Math.cos(clock.ref.current) * 0.5; }); // smooth motion from clock.ref
  return <group ref={ref}><mesh castShadow><cylinderGeometry args={[0.5, 0.5, 0.4, 48]} /><Metal tone="aluminium" /></mesh></group>;
}

export default function App() {
  const clock = useClock({ speed: 2 });
  return (
    <Stage scene={<Scene><mesh><cylinderGeometry args={[0.55, 0.55, 2, 48, 1, true]} /><Glass /></mesh><Piston clock={clock} /><Label at={[0.6, 1, 0]}>piston</Label></Scene>}>
      <Panel at="top-right"><Stat label="Crank angle" value={`${Math.round(clock.t % 360)}°`} /></Panel>
      <Panel at="bottom" glass><ControlBar clock={clock} /></Panel>
    </Stage>
  );
}
```

Show it with `display: "hero"` (first item of the view, sections below) or `display: "page"` (the only item). A 3D scene in a card comes back as a warning.


## Data, params and page parts

For a page design that reads the view's queries (`examples/inspector.md`):

| Part | Use |
|---|---|
| `useQuery` | `const rows = useQuery<Row>("by_region")`: a query's rows (list it in the design's `data`); updates when params change. |
| `useParamState` | `const [cut, setCut] = useParamState<number>("cutoff")`: a param as state; setting it re-runs its queries. `setParam(name, v)` does the same outside React. |
| `Picker` | `<Picker items={[{id, label, hint?, badge?}]} value={pick} onChange={setPick} />`: pick one case; a rail from `md` up, a select on a phone. |
| `Bars` | `<Bars rows={rows} label="rule" value="score" threshold={cut} thresholdLabel="cutoff" highlight={(r) => r.score > cut} />`: horizontal bars labelled on the bar, with a threshold line. |
| `SearchTable` | `<SearchTable rows={rows} columns={[{key: "name"}, {key: "score", format: "number"}]} onPick={(r) => setPick(r.id)} />`: search, sort, pick a row. |
| `Tabs` | `<Tabs tabs={[{id, label}]} value={tab} onChange={setTab}>…</Tabs>`: switch views of the same thing. |
| `fmt` | `fmt(0.42, "percent")`, `fmt(12500, "compact")`, `"integer"`, `"currency"`, `"ms"`. |
| `Surface` | `<Surface kind="contour" scrim="left" />` fills its parent behind content; with children it is the container. Kinds: `grain`, `paper`, `blueprint`, `dots`, `contour`, `halftone`, `thermal`, `clouds`, `iridescent`, `mesh` (soft, slow, the Fluid default). Use `scrim` wherever text sits on it. |
