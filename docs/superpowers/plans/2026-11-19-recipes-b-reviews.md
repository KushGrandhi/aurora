# Recipes B: discriminator verdicts (Task 1, Step 2)

Reviewer: an independent discriminator agent, 2026-11-19. Every verdict below rests on a prototype that was run, measured and screenshotted. Prototypes, harnesses and screenshots are in
`/private/tmp/claude-501/-Users-kush-Documents-projects-aurora/8edb2128-bb6e-4169-850b-601a2b419a61/scratchpad/disc-b/`. Paths below are relative to that folder.

- Prototypes: `www/neon.html` (built from `src/neon.jsx`), `www/grain.html`, `www/paper.html`
- Harnesses: `measure.mjs` (rAF frame times, optional CPU throttle, scroll, vsync off), `trace.mjs` (Chrome trace: raster, GPU and dropped-frame counts while scrolling), `shotb.mjs`, `shotc.mjs`
- Browser: chrome-headless-shell 1208, deviceScaleFactor 2. GPU runs use ANGLE Metal on an **Apple M1 Pro**. "Software" runs use `--disable-gpu`, or SwiftShader for WebGL, as a worst-case floor.

**What the evidence can't show.** No mid-range laptop was available, and an M1 Pro is faster than one. So the numbers are given as GPU cost per frame with vsync off ("uncapped mean"), plus a SwiftShader floor, rather than as "60 fps on a mid laptop". Each "mid laptop" claim below is an inference from those costs and is labelled as one.

---

## (a) Neon bloom: **APPROVE `@react-three/postprocessing@2.19.1` (with `postprocessing@6.39.6`), kit-internal only. Reject halo sprites as the main path; keep them only as the fallback.**

### Compatibility (from npm metadata, then proven by the prototype)
- `@react-three/postprocessing@2.19.1` is the last 2.x release. Its peers are `react ^18.0`, `three >= 0.138.0` and `@react-three/fiber ^8.0`. 3.x needs React 19 and r3f ≥ 9.7, so **3.x is incompatible**.
- `postprocessing@6.39.6` has the peer `three >= 0.168.0 < 0.188.0`. The repo has three 0.187.0, which is inside that range. **Pin it.** A bump to three 0.188 breaks this peer. (The repo's `"three": "^0.187.0"` already caps it at <0.188.)
- The prototype renders on React 18.3.1, r3f 8.18.0, drei 9.122.0 and three 0.187.0 with zero page errors or console errors (`errs: []` in every run).

### Bundle size (esbuild, minified, gzip -9; react, three, r3f, drei and three-stdlib external, as they already ship in `/lib/`)
| What gets bundled | gzipped |
|---|---|
| `export *` from `@react-three/postprocessing`, i.e. a new import-map entry | **209.8 KB** |
| `{ EffectComposer, Bloom, Noise, Vignette }` only, i.e. kit-internal | **19.1 KB** |
| raw `postprocessing` `{EffectComposer, BloomEffect, RenderPass, EffectPass}` | 16.2 KB |
| three's own `UnrealBloomPass` + `EffectComposer` + `OutputPass` (alternative) | 4.8 KB |

Both ways pass the ≤ 400 KB criterion. The current `/lib` JS totals 1,455 KB gzipped (measured on `packages/renderer/dist/lib`). These are esbuild numbers, and **Task 5 must re-measure with the real `vite build --config vite.sandbox.config.ts`** (total `dist/lib/**/*.js` gzipped, before and after) and assert growth ≤ 400 KB.

### Frame cost (scene: low-poly icosahedron, 2 neon tubes, a grid, a sun; rotating)
Uncapped mean ms per frame, M1 Pro, DPR 2:

| mode | 390×844 | 1440×900 | SwiftShader 1440×900 |
|---|---|---|---|
| none | 1.06 | 1.60 | 64.6 |
| halo sprites + additive shell | 2.04 | 3.21 | 111.7 |
| **postprocessing Bloom (mipmapBlur)** | **3.29** | **4.59** | 300.7 |
| three UnrealBloomPass | 3.33 | 4.69 | – |

With vsync on, every mode presents 115–121 fps (120 Hz panel) at 390, and pp presents 115.7 fps at 1440.

Bloom's cost depends on DPR. At 1440×900 the uncapped figures are: dpr 1 = 2.7–2.9 ms, dpr 1.5 = 3.95–4.1 ms, dpr 2 = 5.35–5.41 ms (p95 up to 24.7 ms).
*Inference:* a mid laptop GPU, roughly 3–4× slower than an M1 Pro, lands at about 11–16 ms at dpr 1.5 and over budget at dpr 2. Hence the DPR cap and the auto-fallback below.

### Look (screenshots)
- `shots/a-pp-1440.png` and `shots/a-pp-390.png`: a real neon glow. Soft falloff, glow colour tinted by the tube, and the same look at both sizes. **Recognisable.**
- `shots/a-halo-1440.png`: it glows, but the additive shell tube shows **hard polygon facets**, and the sprite chain leaves **blotches** where it overlaps the bright sun. It reads as a fake glow. It's acceptable as a fallback, not as the look.
- `shots/a-unreal-390.png`: UnrealBloomPass **blew out the whole frame at 390** with the same settings that were tuned at 1440 (its radius depends on the viewport). OutputPass also re-tone-maps `toneMapped={false}` neon, which washed the cyan out in the first tuning run. That screenshot was overwritten by the re-run, so this observation is recorded from viewing it, and `shots/a-unreal-1440.png` is now the re-tuned run. **Rejected:** it's cheap in bytes, but you have to tune it per viewport.
- First pp run (`luminanceThreshold 0.6`, plain sRGB colours) barely glowed. Glow only works when **neon colours are HDR** (colour × 4, `toneMapped={false}`) **with `luminanceThreshold = 1`**. Only neon then blooms, and the faceted solids stay crisp.

### Interface implications for Task 5
- `Neon({color, intensity})` must write an HDR colour, `color × (2..6)` driven by `intensity`, with `toneMapped={false}`. Bloom keys on luminance > 1, so nothing else in the scene blooms.
- `Bloom({strength})` = `<EffectComposer multisampling={0}><Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.3} intensity={strength ?? 1.4} radius={0.7}/></EffectComposer>`, imported **inside `kit/neon.tsx` by name only**. Do **not** add `@react-three/postprocessing` to `IMPORT_MAP` or `ESM_ENTRIES` (that adds 210 KB instead of 19 KB, and designs should use the kit part anyway).
- `Bloom` caps the Canvas DPR at 1.5 while it's mounted. It also uses drei's `PerformanceMonitor` (already bundled) to swap itself for the halo fallback when fps drops. It renders the halo fallback, not the composer, under reduced motion if the scene is static, and when the composer throws.
- Add deps: `"@react-three/postprocessing": "2.19.1"` and `"postprocessing": "6.39.6"`, both exact pins. Add a test that `three` stays `<0.188` or the peer warning appears.
- The test "frame time under 20 ms on the gallery demo" should run with Bloom at dpr 1.5. On CI hardware it should be reported, not used as a gate, because headless GPU varies.

---

## (b) Film and grain: **APPROVE one Canvas 2D overlay (pre-rendered film-grain tiles, stepped at 18 fps). REJECT animated SVG `feTurbulence`.**

### Cost while scrolling (Chrome trace over 3 s of continuous scroll; `trace.mjs`)
390×844 at CPU ×4 throttle; 1440×900 unthrottled. Raster figures are "raster tasks / total ms in 3 s".

| mode | GPU raster 390 | GPU task ms 390 / 1440 | **software raster ms 390 / 1440** | dropped frames (GPU 390) |
|---|---|---|---|---|
| none | 13 / 2.2 | 5.4 / 6.8 | 15.9 / 24.5 | 2 |
| **canvas tiles** | 13 / 2.2 | 16.1 / 28.2 | **19.4 / 22.6** | 4 |
| CSS tile + `steps()` transform | 13 / 2.5 | 5.2 / 5.0 | 17.8 / 22.0, but software composite 682 ms vs 161 ms | 5 |
| **SVG feTurbulence, seed animated** | 221 / 4.5 | 32.8 / **89.9** | **587.7 / 2429.1** | 13 |
| SVG feTurbulence, static | 13 / 2.6 | 5.2 / 6.7 | 16.1 / 71.4 | 0 |

- Animated feTurbulence re-rasterises the full-viewport filter on every seed change. With software raster that's about 11 ms per change at 390 and **about 45 ms per change at 1440 (81% of a raster thread)**, so the grain can't keep 18 fps and it starves page tiles. That fails "60 fps at 390" on any device without GPU raster.
- The canvas draw itself (pattern `fillRect` per step) measured **p50 0.00 ms, max 0.10 ms (390) and 0.30 ms (1440)** of main-thread time at CPU ×4 (`drawcost.mjs`). Generating the tiles is a one-time cost.
- With vsync on, all modes presented ~120 fps on the M1 Pro (rAF p95 ≤ 10.1 ms). rAF timing alone doesn't reveal raster cost, which is why the trace numbers above are the evidence.

### Film versus static (looked at `shots/b-compare-0.35.png`, exaggerated to opacity 0.35, and `shots/b-compare-0.08.png`, the real 0.08)
Strips from top to bottom: canvas film tile, binary per-pixel noise, SVG feTurbulence (baseFrequency 0.75, 2 octaves), CSS tile.
- **Canvas film tile:** soft, clumped, mid-tone, warm grain. It reads as **film grain**. At 0.08 it's subtle but visible on both the paper and the photo.
- **Binary per-pixel noise** (the naive "noise" implementation): harsh salt and pepper. It reads as **TV static** or dithering. This is the failure the criterion warns about, and it shows the tile recipe matters more than the technology.
- **SVG fractalNoise:** low contrast around mid-grey. At 0.08 it's **invisible**, and at 0.35 it reads as a smooth paper haze, not grain. You'd have to add contrast (feComponentTransfer), which raises its cost further.
- The CSS tile has the same character as the canvas tile, slightly blockier.

### Alternative the plan missed
The plan didn't consider a **CSS-only tile**: generate the tile once, put it on a fixed oversized div via `background-image: url(data:)`, and animate it with `animation: … steps(18)` on `transform`. It costs zero JS per frame and has the lowest GPU cost. But with software compositing it composites a 200%-size layer every frame (682 ms vs 161 ms per 3 s), so it's not better than the canvas on low-end machines. **Not chosen.** It's a reasonable reduced-JS variant if the canvas ever proves heavy.

### Interface implications for Task 2 (Grain) and Task 6 (Film)
- `Grain` is one `position:fixed` canvas at **CSS-pixel resolution, not DPR** (the browser upscale softens the grain into film-like clumps). It uses 4 pre-rendered 256² tiles: gaussian fine noise plus a half-resolution clump layer, centred at 128 ± 48, warm/cool/mono tint per `tone`, from a seeded mulberry32 (**no `Math.random`**). Each step draws one tile with an offset, at `useStepped(18)` cadence. It doesn't redraw under reduced motion (one static frame). Opacity ≤ 0.08, `pointer-events:none`. A module-level singleton gives one canvas per page.
- `Film` reuses the same Grain canvas, so there's still one canvas per page. Its weave, flicker and vignette are CSS transforms, opacity and gradients on the wrapper, plus dust and scratches drawn into the same canvas on the stepped tick. Grain alone doesn't make "projected film". The weave, flicker and dust carry that, so keep the controller visual check.
- Task 2's test "frame time under 20 ms while scrolling at 390" needs a trace-based check, not just rAF deltas, to mean anything. Add an assertion that no animated `feTurbulence` exists in the Grain or Film DOM. `Boil`'s per-frame SVG displacement re-seed has the **same cost profile as the rejected animated feTurbulence**: limit Boil to small elements (illustrations, not full-page) and measure it in Task 2.

---

## (c) Torn and cut paper: **APPROVE SVG paths from seeded noise, computed in CSS pixels from the measured box. REJECT CSS masks.**

### Determinism (`shotc.mjs`)
- Same seed and size gives an identical path. A different seed gives a different path (`same: true, diff: true`).
- Two fresh browser launches gave **identical path hashes (`365a2f981a`) and identical full-page PNG hashes (`6e308a887e`)**. All 16 pieces were distinct.
- Cost: 0.091 ms per path (480×300 torn, 4.3 KB of path data).
- The path depends on the box size. That's intended, since it keeps the tear amplitude constant in px. A text reflow re-tears the piece, deterministically for a given size.

### Crispness at 3 sizes (`shots/c-corners-x3.png` = corners of the 160, 480 and 1200 px pieces, 3× nearest-neighbour zoom, DPR 2)
Vector-crisp at all three sizes, with the **same tear amplitude (5 px) at every size**, because the noise is sampled per CSS px of perimeter rather than stretched from a viewBox.

### Shadow realism (`shots/c-1440-full.png`, `shots/c-390.png`)
The shadow is two stacked `drop-shadow`s on the SVG: a tight contact shadow `0 (0.5+0.5d)px (0.5+0.5d)px α.38` plus an ambient one `0 3d px 6d px α(.10+.04d)`. Depth 0–3 read as increasingly lifted sheets (`shots/c-390.png` shows this most clearly). The torn variant's pale fibre core (the same path under the colour, thicker, in `#f4efe4`) is what makes it read as torn paper rather than a wobbly card.
*Flaw found:* the fibre rim has a uniform 3 px stroke and reads slightly like an outline. Vary its width with the noise in Task 4.

### CSS masks: why rejected (`shots/c-crop-mask.png`, the second row in `c-1440-full.png`)
- A pure-CSS mask is a repeating edge tile, so its **120 px period is visible** on the 560 px piece. That's a "looks fake" trait.
- It only covers the edges you tile, so the sides stay ruler-straight unless you add 4 tiles and corner handling.
- The mask clips the element's own `box-shadow`, so shadows need a wrapper `filter` anyway.
- A seeded mask (a per-piece generated SVG data URI) is just option C1 with an extra encode step, and it stretches if `mask-size` is relative.

### Cost
Scrolling the paper page at 390 (CPU ×4) gave 0 frames over 20 ms. The trace shows GPU raster 22 tasks / 6.2 ms. With software raster it's **209 ms over 20 tile rasters**, mostly the per-piece `feTurbulence` fibre filter plus the drop-shadows. That's a one-time cost per tile, but it's the expensive part.

### Interface implications for Task 4
- `Cutout` renders an absolutely positioned `<svg>` behind its children. A ResizeObserver measures the box. `edgePath(w, h, seed, edge)` is a pure exported function (unit-testable without a browser), using mulberry32 and 2-octave value noise along the perimeter:
  - torn: 5 px amplitude, 3 px step;
  - deckle: 1.6 px amplitude, 2 px step;
  - cut: 2–4 straight scissor strokes per side with ±4 px corner offsets.
- The e2e test "same seed gives the same path" must fix the size, because the path depends on size by design.
- Fibre texture: **one shared `<pattern>` or tile per page**, generated once, not a `feTurbulence` filter per piece. The software raster cost above comes mostly from per-piece filters.
- `depth` maps to the two-layer drop-shadow formula above. "Depth 3 > depth 1" can be asserted on the computed `filter` string.
- `PaperStack` parallax must move pieces with `transform` on a wrapper only. The filter and path must not change during motion, so the shadowed layer is rastered once and only composited.
- A long label in a 300 px-wide piece wraps to 4 lines and the edge follows the new height (`shots/c-1440-full.png`, top right). `shots/c-390.png` shows the pieces at phone width, but the label piece is below its fold. Task 4's 390 px wrap test is still needed.

---

## Plan changes required
1. **Task 5:** pin `@react-three/postprocessing@2.19.1` and `postprocessing@6.39.6`, and keep three `<0.188`. Import them by name inside the kit only, with no import-map entry. Neon uses HDR colour with threshold 1. Bloom caps DPR at 1.5 and has a PerformanceMonitor-driven halo fallback. Re-measure the real vite `dist/lib` growth (≤ 400 KB gzipped; expected about 20 KB).
2. **Task 2:** Grain uses seeded film tiles (gaussian plus clumps, not binary noise) on one CSS-px canvas, stepped at 18 fps. The scroll-performance test uses trace raster and dropped-frame metrics, not rAF alone. Boil's per-frame SVG re-seed is the rejected cost profile, so restrict it to small elements and measure it.
3. **Task 4:** `edgePath` is a pure, exported, size-aware function. The fibre texture is shared once per page, not one filter per piece. Parallax uses transforms only.
4. **Task 6:** Film shares the Grain canvas, keeping one canvas per page.
