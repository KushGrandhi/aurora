# Recipes B: the elements first, then recipes that compose them

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the UX elements each style needs as real `aurora/kit` parts, each with a live demo. Then rewrite recipes as exact compositions of those parts, with working starters. A model using a recipe should get a page that visibly belongs to that style, not the default dark page.

**Why (Kush, 2026-11-19):** "you were supposed to have the elements required, UX required and write recipes on how to use them." Plan A built the plumbing (loader, discovery, `start`, MCP, skill delivery) and Apple's motion maths. Its recipes are prose over the old kit. In the Farq Hai test, Haiku and Sonnet asked for recipes, got nothing they could build with, and fell back to their own default style.

**Architecture:**
- **Elements:** new kit files in `packages/renderer/sandbox/kit/`, one per element family:
  - `type.tsx`: display type;
  - `controls-fluid.tsx`: Apple-style controls;
  - `effects.tsx`: grain, film, boil, stepped time;
  - `paper.tsx`: cut paper;
  - `neon.tsx`: low-poly neon 3D;
  - `film.tsx`: silent film.

  Every element is exported from `aurora/kit`, documented in `kit.md`, shown in a live **element gallery** view, and tested in e2e (renders, has no design warnings, honours reduced motion, works at phone width).
- **Recipes:** each look recipe gets a `## Compose` section listing the exact kit parts, props and values, plus a code block of the page shell. Its starter is built only from those parts.
- **Fluid** becomes the default look when nothing matches, with its own starter.

**Tech Stack:** React 18, `motion` v12, three / r3f v8 / drei v9, SVG filters, and Canvas 2D. A new library only if Task 1's review approves it, bundled offline.

**Spec:** `docs/superpowers/specs/2026-11-19-recipes-design.md`. Goals 1, 2, 4 and 5, Anti-goals, and "Principle: an option".

**Rule for this plan:** nothing is pushed or deployed. Kush decides after seeing the work.

## Global Constraints

- **No breaking change.** Existing kit exports, defaults and views are unchanged. New parts are additive.
- **The sandbox has no network.** Every asset (noise, textures, fonts) is generated in code or already served by aurora.
- **Every animated element honours reduced motion.** It has a static, readable state under `prefers-reduced-motion: reduce`. Stepped and flicker effects stop.
- **Nothing moves over text.** Effects overlays use `pointer-events: none` and stay under text, or are low-opacity film grain at 0.08 or below over everything.
- **Apple's motion rules apply under every look.** Use the springs from `fluid.ts`, interruptible animation and press feedback. A look can step its timing (12–18 fps) but never removes press feedback or reduced-motion support.
- **Size.** Each element file stays under 400 lines. Each starter view stays under 60 KB.
- **Sub-agents** run on Opus or lower.
- **Visual bar.** For each element task, the controller screenshots the gallery section at desktop and phone widths and checks it against the look's reference (Task 1 writes the references). A part that only recolours the default page fails, even if its tests pass.

## Review Focus

1. **Low-end machines:** the film, grain and boil effects keep 60 fps scrolling on a phone-width viewport. They use one canvas or one SVG filter per page, not one per element. Test in Task 3.
2. **Dark and light stages:** each element reads correctly on a light and a dark palette (paper on dark, neon on light). Tested in the gallery e2e (Task 7).
3. **WebGL unavailable:** neon 3D elements fall back to a static, styled 2D image and never throw. Mirror `kit-nowebgl.spec.ts` (Task 5).
4. **Long content:** title cards and sheets with long text wrap and never overflow at 390 px (Tasks 4 and 6).
5. **Keyboard:** Segmented, Toggle, Sheet and Draggable-based controls work with the keyboard and show visible focus (Task 3).

---

### Task 1: References and the discriminator review

**Files:**
- Create: `docs/superpowers/plans/2026-11-19-recipes-b-references.md`
- Create: `docs/superpowers/plans/2026-11-19-recipes-b-reviews.md`

- [ ] **Step 1: An Opus agent writes a one-page reference per look** (Fluid, Paper Cut-out, Low-Poly Neon 3D, Silent Film), from real-world sources it researches: Apple HIG and WWDC talks; paper-craft and cut-out animation; low-poly neon and synthwave 3D; 1920s intertitles and film.

  Each reference has:
  - the 5–8 visual and motion traits that make the style recognisable;
  - the elements needed to produce each trait;
  - what would make it look fake.

  No copying of any specific work.
- [ ] **Step 2: An independent discriminator agent** decides, with prototypes in the scratchpad:
  - (a) bloom for neon: add `@react-three/postprocessing`, bundled offline, versus emissive materials plus additive halo sprites. Criterion: a recognisable glow at 60 fps on a mid laptop, with the sandbox bundle growing by no more than 400 KB gzipped.
  - (b) film and grain: one Canvas 2D overlay versus SVG `feTurbulence`. Criterion: 60 fps scroll at 390 px, and it looks like film, not static.
  - (c) torn and cut paper edges: SVG paths from seeded noise versus CSS masks. Criterion: deterministic, crisp at any size, and a layer shadow that reads as stacked paper.

  Verdicts go in the reviews file.
- [ ] **Step 3: Commit** with `docs(recipes-b): style references and discriminator verdicts`.

---

### Task 2: Shared effects and stepped time

**Task 1 binding:**
- `Grain` is one Canvas 2D overlay per page. It is drawn from pre-made, seeded gaussian-plus-clump film-grain tiles and stepped at 18 fps. Never binary or per-pixel noise, never animated `feTurbulence`. Film (Task 6) shares this canvas.
- `Boil` re-seeds an SVG filter every frame, so it is for small elements only. Document that limit and measure its raster cost.
- The scroll performance test reads Chrome trace metrics (raster and paint time), not only frame timing. See `docs/superpowers/plans/2026-11-19-recipes-b-reviews.md` (b).

**Files:**
- Create: `packages/renderer/sandbox/kit/effects.tsx`
- Modify: `kit/index.ts`, `packages/server/src/skill/kit.md`
- Test: `packages/renderer/e2e/elements.spec.ts`

**Interfaces (all exported from `aurora/kit`):**

```ts
export function useStepped(fps?: number, opts?: { jitter?: number }): { frame: number; t: number; jitter: (seed: number) => [dx: number, dy: number, rot: number] };
  // a clock that ticks at fps (default 12); jitter() gives a stable per-frame offset (px, px, deg); paused + zero jitter under reduced motion
export function Boil(p: { children: ReactNode; amount?: number; fps?: number }): JSX.Element;  // hand-drawn line boil: re-seeds an SVG displacement each frame
export function Grain(p: { opacity?: number; tone?: "warm" | "cool" | "mono" }): JSX.Element; // one full-page canvas overlay, opacity ≤ 0.08 default 0.05
```

- [ ] **Step 1: Write the failing e2e tests.**
  - `useStepped(12)` advances its frame about 12 times per second, within ±2, and stays frozen under reduced motion.
  - `Grain` mounts one canvas per page even when used twice.
  - `Boil` changes its filter seed between frames and doesn't change it under reduced motion.
  - The page with all three keeps a frame time under 20 ms while scrolling at 390 px (Review Focus 1).
- [ ] **Step 2: Run the tests and confirm they fail.**
- [ ] **Step 3: Implement the elements and document them in `kit.md`.**
- [ ] **Step 4: Run the tests and confirm they pass.** Then the controller screenshots the demo, as the visual bar requires.
- [ ] **Step 5: Commit.**

---

### Task 3: Fluid elements (the Apple default)

**Files:**
- Create: `kit/type.tsx`, `kit/controls-fluid.tsx`
- Modify: `kit/Surface.tsx` (new kind `mesh`: a soft, slow multi-stop gradient), `kit/index.ts`, `kit.md`
- Test: `e2e/elements.spec.ts`

**Interfaces:**

```ts
export function Display(p: { as?: "h1"|"h2"|"h3"|"p"; size: "hero"|"title"|"headline"|"body"|"caption"; children: ReactNode; className?: string }): JSX.Element;
  // size-specific tracking (hero −0.03em … caption +0.01em), optical line heights, balanced wrapping
export function Segmented<T extends string>(p: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }): JSX.Element; // spring thumb, arrow keys
export function Toggle(p: { on: boolean; onChange: (v: boolean) => void; label: string }): JSX.Element;  // thumb follows the drag, spring settle
export function Sheet(p: { open: boolean; onClose: () => void; detents?: number[]; children: ReactNode }): JSX.Element;
  // bottom sheet: drag with rubber band, flick to a detent (project + nearest), Esc closes, focus trapped, same path in and out
export function Counter(p: { value: number; format?: (n: number) => string }): JSX.Element;  // rolling digits on a spring
export function Card(p: { children: ReactNode; onPress?: () => void; className?: string }): JSX.Element; // Pane material, lift on hover, Press feedback
```

- [ ] **Step 1: Write the failing tests.**
  - Segmented: arrow keys move the selection and its thumb settles under it.
  - Toggle: works by click, by drag past halfway, and by the Space key.
  - Sheet: a flick lands on the nearest detent after projection; dragging past the top rubber-bands; Esc closes it; focus returns to the opener.
  - Counter: shows the final value under reduced motion.
  - Display hero text has negative letter-spacing.
  - Keyboard focus is visible on every control (Review Focus 5).
- [ ] **Step 2: Run the tests and confirm they fail.**
- [ ] **Step 3: Implement.** Use only `fluid.ts` springs and the existing `Pane`, `Press` and `Draggable`.
- [ ] **Step 4: Run the tests and confirm they pass.** Then do the controller visual check against the Fluid reference.
- [ ] **Step 5: Commit.**

---

### Task 4: Paper cut-out elements

**Task 1 binding:**
- Export a pure `edgePath(w: number, h: number, seed: number, edge: "torn"|"cut"|"deckle"): string`. It returns a seeded SVG path in CSS pixels from the measured size. The seed test uses a fixed size.
- Use one shared fibre texture per page, never a filter per piece.
- Torn edges get a 1–3 px lighter fibre fringe. Shadows build up where layers stack: a two-layer drop shadow that grows with depth.
- `Cutout` takes `jitter?: boolean`, using `useStepped` for stop-motion hand jitter.
- Parallax moves pieces with transforms only.

See the reviews file (c) and the references (Paper Cut-out).

**Files:**
- Create: `kit/paper.tsx`
- Modify: `kit/index.ts`, `kit.md`
- Test: `e2e/elements.spec.ts`

**Interfaces (per Task 1 verdict c):**

```ts
export function Cutout(p: { children?: ReactNode; color: string; edge?: "torn" | "cut" | "deckle"; seed?: number; depth?: 0|1|2|3; className?: string; style?: CSSProperties }): JSX.Element;
  // a paper piece: seeded edge path, fibre texture, contact shadow that grows with depth
export function PaperStack(p: { children: ReactNode; parallax?: "pointer" | "scroll" | "none" }): JSX.Element;
  // layers its Cutout children by depth; pointer/scroll parallax on a spring, off under reduced motion
export function Pin(p: { at: [x: string, y: string]; children: ReactNode }): JSX.Element;  // a brad/split-pin joint so a Cutout limb can rotate like a puppet
```

- [ ] **Step 1: Write the failing tests.**
  - The same seed gives the same edge path, and different seeds give different paths.
  - Depth 3 has a larger shadow than depth 1.
  - Parallax moves the layers by depth and doesn't move them under reduced motion.
  - A long text label inside a Cutout wraps at 390 px (Review Focus 4).
- [ ] **Step 2: Run the tests and confirm they fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the tests and confirm they pass.** Then do the controller visual check: it must read as stacked cut paper, not rounded cards.
- [ ] **Step 5: Commit.**

---

### Task 5: Low-poly neon 3D elements

**Task 1 binding:**
- **Bloom library:** `@react-three/postprocessing@2.19.1` with `postprocessing@6.39.6`, both pinned. Keep three below 0.188. Import them inside the kit only, with no import-map entry. Re-measure how much the real vite sandbox build grows; it must stay at 400 KB gzipped or less.
- **How Bloom works:** neon colours are pushed above white (colour × 4, untone-mapped) and Bloom uses threshold 1. DPR is capped at 1.5. Use drei `PerformanceMonitor` to drop to the halo-sprite fallback.
- **Added from the references:** `SynthSun` (a banded horizon sun and dusk sky) and `NeonText` (tube glow for HTML headings, done with CSS text-shadow layers).
- **With WebGL off:** show a styled still scene (grid, sun, sky drawn in 2D), not a notice.

**Files:**
- Create: `kit/neon.tsx`
- Modify: `kit/index.ts`, `kit.md`
- Test: `e2e/elements.spec.ts`, `e2e/kit-nowebgl.spec.ts`

**Interfaces (per Task 1 verdict a):**

```ts
export function Neon(p: { color: string; intensity?: number }): JSX.Element;   // emissive tube material with glow
export function Toon(p: { color: string; steps?: 2|3|4 }): JSX.Element;        // stepped cel shading
export function LowPoly(p: { children: ReactNode }): JSX.Element;              // flat shading + faceting for its meshes
export function NeonGrid(p: { color?: string; fade?: number }): JSX.Element;   // horizon grid floor with distance fade and fog
export function Bloom(p: { strength?: number }): JSX.Element;                   // scene-level glow (or halo fallback); `Glow` is already a kit material
```

- [ ] **Step 1: Write the failing tests.**
  - A Scene with a LowPoly mesh, a Neon tube, a NeonGrid and Bloom renders a canvas and gives no design warning.
  - With WebGL off, the fallback is a styled 2D image and nothing throws (Review Focus 3).
  - The frame time stays under 20 ms on the gallery demo.
- [ ] **Step 2: Run the tests and confirm they fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the tests and confirm they pass.** Then do the controller visual check: real glow, faceted forms, a horizon grid.
- [ ] **Step 5: Commit.**

---

### Task 6: Silent film elements

**Task 1 binding:**
- `Film` shares Grain's canvas, so there is one canvas per page.
- `Film` takes `aspect?: "4:3" | "full"`: a 4:3 gate with soft corners.
- `tint` adds `"amber" | "rose"`.

See the references (Silent Film).

**Files:**
- Create: `kit/film.tsx`
- Modify: `kit/index.ts`, `kit.md`
- Test: `e2e/elements.spec.ts`

**Interfaces (per Task 1 verdict b):**

```ts
export function Film(p: { children: ReactNode; fps?: number; weave?: number; flicker?: number; tint?: "silver" | "sepia" | "cyan" }): JSX.Element;
  // projector look over its children: stepped gate weave (useStepped 18), exposure flicker, vignette, dust/scratches; static under reduced motion
export function TitleCard(p: { children: ReactNode; frame?: "deco" | "plain" | "ornate" }): JSX.Element;  // intertitle: bordered card, period type, centred
export function Iris(p: { open: boolean; children: ReactNode; at?: [string, string] }): JSX.Element;      // iris in/out transition (same path both ways)
```

- [ ] **Step 1: Write the failing tests.**
  - Film's weave changes each frame at about 18 fps and stops under reduced motion.
  - The flicker never takes text contrast below 4.5:1.
  - Iris closes and opens along the same path.
  - A long TitleCard text wraps at 390 px (Review Focus 4).
- [ ] **Step 2: Run the tests and confirm they fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the tests and confirm they pass.** Then do the controller visual check: it must look like projected film, not a sepia filter.
- [ ] **Step 5: Commit.**

---

### Task 7: The element gallery (Kush checkpoint)

**Files:**
- Create: `packages/server/src/skill/examples/elements/` (`view.json` and `App.tsx`)
- Modify: `skill.ts` (an `examples/elements.md` entry), `e2e/examples.spec.ts`

- [ ] **Step 1: Build one aurora page** that shows every new element live: Fluid controls, effects, paper, neon and film.
  - Each element has a short label, its props as code, and a light/dark stage switch (Review Focus 2).
  - It uses only the kit parts it shows.
- [ ] **Step 2: e2e:** the page renders with no error and no design warning on both stages, at desktop and phone widths.
- [ ] **Step 3: Render it on the local branch server and screenshot every section.**
- [ ] **Step 4: Send Kush the link and the screenshots.** Fold in his feedback (as new tasks if needed) before Task 8.
- [ ] **Step 5: Commit.**

---

### Task 8: Four look recipes built from the elements, with starters

**Files:**
- Create: `packages/server/src/recipes/look/{fluid,paper-cutout,neon-lowpoly,silent-film}/recipe.md`, plus `starter/` with `view.json` and `App.tsx`
- Modify: `packages/server/src/recipes/find.ts` (`DEFAULTS.look = "fluid"`; the "no look matched" line offers Fluid's `start` as the safe default)
- Modify: `packages/server/test/recipes-content.test.ts`

**Recipe shape:**
- the existing headings;
- a `## Compose` section: a table of the trait → kit part → props/values, then a code block of the page shell (about 30–60 lines) using only kit parts and tokens;
- `## Never`: concrete failures from the Task 1 reference.

Each starter is the Compose shell with the `Body` slot, so it works with all 5 form skeletons.

- [ ] **Step 1: Write the failing content tests.**
  - Each new look has a `## Compose` section whose code block imports only names that `aurora/kit` exports.
  - Its starter uses at least 3 of the look's own elements.
  - `DEFAULTS.look` is `"fluid"`.
- [ ] **Step 2: Run the tests and confirm they fail.**
- [ ] **Step 3: Write the recipes and starters.**
- [ ] **Step 4: Extend `starters.spec.ts`** to 7 looks × 5 skeletons. All 35 render clean.
- [ ] **Step 5: Do the controller visual check of all 4 starters × 2 skeletons.** Then commit.

---

### Task 9: Rewrite the existing recipes as compositions

**Files:**
- Modify: the 9 existing look recipes, the 6 motion recipes, and the 9 form recipes under `packages/server/src/recipes/`

- [ ] **Step 1: Write the failing tests.**
  - Every look and motion recipe has a `## Compose` section whose code imports only real kit exports.
  - Every form recipe names its layout parts and its reader controls as kit parts.
  - No recipe body has a paragraph over 80 words: prose gets replaced by tables and code.
- [ ] **Step 2: Run the tests and confirm they fail.**
- [ ] **Step 3: Rewrite each recipe** around the kit parts it uses. Today's looks get the shared elements where they fit: Grain and Boil for field-guide and picture-book; stepped time for brutalist; Film for cinematic-dark.
- [ ] **Step 4: Run the tests, `recipes-find`, and the real-recipe table and held-out set,** and confirm they pass.
- [ ] **Step 5: Commit.**

---

### Task 10: The recipe explorer (Kush checkpoint)

- [ ] **Step 1: Build an aurora page** listing every recipe by axis, with search. For each:
  - its Compose table and code;
  - swatches and fonts;
  - links to every rendered starter on the branch server, from a script that renders them all.
- [ ] **Step 2: Render it, screenshot it, and send Kush the link.** Fold in his feedback.
- [ ] **Step 3: Commit the page's source** under `examples/` (it is also a good example of an explorer page).

---

### Task 11: The eval

- [ ] **Step 1: Run each model on the same requests,** full data each time (inline data, plus the recording for Farq Hai):
  - Haiku and Sonnet;
  - before (live v0.9.3) and after (the branch);
  - Farq Hai plus 3 others from the spec's 8: a mechanism, a monitor, a kids' explainer.
- [ ] **Step 2: Screenshot every page at desktop and phone widths.** A blind Opus judge scores form and quality out of 6, using the rubric in `docs/evals/2026-11-forms-diversity.md`.
- [ ] **Step 3: Write `docs/evals/2026-11-recipes-b.md`** with the scores, the screenshots and the tool-call traces: which recipe or `start` each model used.
- [ ] **Step 4: Send Kush the results.** He decides on pushing.
