# Recipes A: foundation, recipe system and discovery — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Step 1 of the recipes design. It adds:
- Apple-style fluid motion parts to `aurora/kit`, opt-in;
- recipes on three axes (form, look and motion) that the server loads from the repo and from an operator pack folder;
- discovery by requirement in `aurora_guide`;
- MCP resources and a prompt;
- an optional `start` tool;
- `aurora skill --from`;
- an optional `recipe` field in the view;
- today's forms and looks turned into recipes.

Nothing that exists today changes behaviour.

**Architecture:**
- **Recipes:** each one is a folder under `packages/server/src/recipes/<axis>/<name>/`, holding `recipe.md` (front matter plus body) and, for looks and forms, optional design files.
- **Loading:** one loader reads the built-in folder plus `AURORA_RECIPES_DIR`. It is cached once per process and used by the MCP server (local and hosted), `generateSkillFiles` and the `GET /api/skill` route.
- **Discovery:** a pure, deterministic ranker over each recipe's front matter.
- **Kit:** the fluid parts are new files in `packages/renderer/sandbox/kit/`. Existing parts gain opt-in props whose defaults are unchanged.

**Tech Stack:** Node 22, TypeScript, `@modelcontextprotocol/sdk` 1.32.2 (`registerTool`, `registerResource`, `registerPrompt`), zod 4, React 18 and `motion` v12 in the sandbox, vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-19-recipes-design.md`. Read its "Principle: an option, not a replacement" section first; it governs every task.

**Later plans:**
- **Plan B:** the four new looks (Fluid, Paper Cut-out, Low-Poly Neon 3D, Silent Film) with starters, the remaining starters for existing looks, the recipe design checks, the 8-request eval on Haiku, Sonnet and a local model, and the baseline run. The baseline can run against the deployed v0.9.3 at any time.
- **Plan C:** the other reel looks.

## Global Constraints

- **No breaking change.** Every existing unit and e2e test passes unchanged. Existing views render exactly as before, motion included. `Reveal`, `Stagger` and `Grab` keep their current defaults.
- **Nothing is forced.**
  - No tool description, instruction or check requires a recipe or `start`.
  - `render` and `patch` stay exactly as they are.
  - Wherever recipes are mentioned, the text also says building from scratch is fine.
- **One source.** Recipe text and files come only from `loadRecipes()`. MCP, `aurora skill` and `/api/skill` never keep their own copy.
- **Hosted parity.** Every recipe and guide text goes through `forServer(text, hosted)`. Hosted output never contains `` `look` ``, `` `profile` ``, `` `variants` ``, `` `events` ``, `` `compose` ``, `localhost`, `.ndjson`, `/abs/`, `.aurora/views` or "absolute path".
- **Size.** Every `aurora_guide` result (default, `file`, `find` or `recipe`) is under 40,000 characters, and the default answer is under 20,000.
- **The sandbox has no network.** No new runtime libraries in the sandbox or server unless the Task 1 review approves one.
- **Licence.** Recipes adapted from emilkowalski/skills `apple-design` end with: `Adapted from emilkowalski/skills (apple-design), MIT licence, and Apple's WWDC 2018 talk "Designing Fluid Interfaces".`
- **Fluid values, verbatim from the playbook:**
  - default spring `{ type: "spring", bounce: 0, duration: 0.4 }`;
  - momentum spring `{ type: "spring", bounce: 0.2, duration: 0.4 }`;
  - projection `(v / 1000) * d / (1 - d)` with `d = 0.998`;
  - rubber band `(o * dim * c) / (dim + c * |o|)` with `c = 0.55`;
  - relative velocity `v / (target - current)`.
- **Pack folder:** env `AURORA_RECIPES_DIR`, one per server, read at start. A pack recipe with the same `axis/name` as a built-in replaces it.
- **Sub-agents** run on Opus or lower, never Fable.

## Review Focus

1. **A broken pack recipe** (bad front matter, unknown axis, or a starter that names a missing file) is skipped with one `aurora: recipe <path> skipped: <reason>` line on stderr. The server still starts and the guide still answers. The test goes in Task 2.
2. **A requirement that matches nothing** (empty, gibberish or Hinglish, such as "bachon ke liye chand") still gets a useful answer: the default picks per axis, never an empty list or an error. The test goes in Task 3.
3. **`start` with an unknown look or form**, or a look with no starter, fails with an error listing the valid names. **`start` with an existing view id** refuses and doesn't overwrite. The test goes in Task 6.
4. **A pack recipe named like a built-in** replaces it: the guide serves the pack's text and stderr logs `replaces built-in`. The test goes in Task 2.
5. **Reduced motion:** with `prefers-reduced-motion: reduce`, `Draggable`, `Press`, `Materialize`, and `Reveal spring` settle at once (opacity only, no travel). The test goes in Task 8.

---

### Task 1: Discriminator review of the three open choices

Per Kush's rule, no code here. An independent Opus agent (not the plan's author) loads the best-matching skill, such as `agent-memory-systems` for ranking or `claude-api` for MCP, and judges each choice against a testable criterion with evidence: a small prototype or the SDK docs. Opinion doesn't count.

**Files:**
- Create: `docs/superpowers/plans/2026-11-19-recipes-a-reviews.md`

- [ ] **Step 1: Dispatch the reviewer** with these three questions and criteria.
  - **(a) Discovery ranking.**
    - Criterion: given the 10 requirement → expected-recipe pairs in Task 3 Step 1, the expected recipe is in the top 3 on its axis for at least 9 of 10. The method is free, local, deterministic, and under 5 ms for 100 recipes.
    - Candidates: BM25 over `title + when + tags` (the default in this plan), tag overlap only, and local embeddings via Ollama `nomic-embed-text`. Embeddings fail "deterministic and no service needed on hosted" unless the review shows otherwise.
  - **(b) Starter mechanism.**
    - Criterion: a model gets a working starter rendered without starter files passing through its context. It works on hosted. It adds no field to the view format and changes nothing in `render`.
    - Candidates: a `start` tool (default), `aurora_guide({recipe})` returning view JSON for the model to send, and an MCP prompt that embeds the view.
  - **(c) Front-matter format.**
    - Criterion: a pack author can write it by hand, and it parses with no new dependency.
    - Candidates: the tiny parser in Task 2 (default) and the `yaml` package.
- [ ] **Step 2: Record each verdict** (approve or reject, the reasons and the evidence) in the reviews file.
- [ ] **Step 3: If anything is rejected,** change the affected task in this plan to match the approved option before building it. Then commit.

```bash
git add docs/superpowers/plans/
git commit -m "docs(recipes): discriminator verdicts for ranking, starters, front matter"
```

---

### Task 2: Recipe format and loader

**Files:**
- Create: `packages/server/src/recipes/load.ts`
- Create: `packages/server/test/recipes-load.test.ts`
- Create: `packages/server/test/fixtures/packs/good/look/test-look/recipe.md`, plus a `starter/App.tsx` next to it
- Create: `packages/server/test/fixtures/packs/bad/look/broken/recipe.md` (no `when:`)
- Create: `packages/server/test/fixtures/packs/override/form/story/recipe.md`

**Interfaces:**
- Produces:

```ts
export type Axis = "form" | "look" | "motion";
export type Recipe = {
  axis: Axis; name: string;            // name: ^[a-z][a-z0-9-]*$ (folder name)
  title: string; when: string;         // `when`: the text discovery matches
  tags: string[]; pairs: string[]; avoid: string[]; kit: string[];  // pairs/avoid: "axis/name"
  body: string;                        // markdown after the front matter, markers intact
  files: Record<string, string>;       // starter/ (look) or skeleton/ (form) files, by name
  source: "builtin" | "pack";
};
export function parseRecipe(text: string, axis: Axis, name: string): Recipe | string; // string = why it is invalid
export function loadRecipeDir(dir: string, source: Recipe["source"], warn: (m: string) => void): Recipe[];
export function loadRecipes(opts?: { packDir?: string; warn?: (m: string) => void }): Recipe[]; // built-ins, then pack overrides
export function recipes(): Recipe[];   // cached loadRecipes({ packDir: process.env.AURORA_RECIPES_DIR })
export const BUILTIN_DIR: string;      // new URL("./", import.meta.url) of src/recipes
```

**Task 1 verdict (approved with changes, see `2026-11-19-recipes-a-reviews.md` (c)):** strip a BOM, turn CRLF into LF and allow trailing spaces on `---`; strip matching quotes; accept `[a, b]`. Warn and skip on indented or continuation lines, `- ` lines, a `>`/`|` value, duplicate keys and lines with no colon. Warn (don't skip) on unknown keys, naming the nearest known key, and on `pairs`/`avoid`/`kit` names that don't resolve. One test per case in the review's table.

**Front matter:** the text between the leading `---` lines, one `key: value` per line. List keys are `tags`, `pairs`, `avoid` and `kit`, comma-separated. `title` and `when` are required. Unknown keys are ignored.

**Files:** a look's starter goes in `starter/`, a form's skeleton goes in `skeleton/`. Every file in that folder is read. A look starter must contain `App.tsx` and `view.json`. A form skeleton must contain `Body.tsx`.

- [ ] **Step 1: Write the failing tests** in `recipes-load.test.ts`:
  - `parseRecipe` on a valid text returns `title`, `when`, `tags: ["a","b"]` and a body that keeps `<!--hosted-->` markers;
  - `parseRecipe` with no `when` returns a string containing `"when"`;
  - `loadRecipes({ packDir: fixtures/packs/good })` contains `look/test-look` with `source: "pack"` and `files["App.tsx"]`;
  - `loadRecipes({ packDir: fixtures/packs/bad, warn })` doesn't throw. `warn` is called once with a message matching `/recipe .*broken.* skipped: .*when/`, and no `look/broken` is returned;
  - `loadRecipes({ packDir: fixtures/packs/override, warn })` returns the pack's `form/story`, whose body contains `OVERRIDE`, and `warn` matches `/form\/story replaces built-in/`;
  - `loadRecipes({ packDir: "/does/not/exist", warn })` returns the built-ins and warns once.
- [ ] **Step 2: Run the tests and confirm they fail.** `npx vitest run packages/server/test/recipes-load.test.ts` fails because the module isn't found.
- [ ] **Step 3: Implement `load.ts`** to the interface. Use `readdirSync` and `readFileSync`, and sort folders by name so the order is deterministic. The override fixture's base needs a built-in `form/story`: create a minimal `packages/server/src/recipes/form/story/recipe.md` now (Task 5 fills it in).
- [ ] **Step 4: Run the tests and confirm they pass.** Then run `npx vitest run packages/server` to check nothing else broke.
- [ ] **Step 5: Commit** with `feat(recipes): recipe format and loader with operator pack folder`.

---

### Task 3: Discovery by requirement

**Files:**
- Create: `packages/server/src/recipes/find.ts`
- Create: `packages/server/test/recipes-find.test.ts`

**Interfaces:**
- Consumes: `Recipe` and `Axis` (Task 2).
- Produces:

```ts
export type Pick = { recipe: Recipe; score: number; why: string };  // why: one line, names the matched words
export function findRecipes(all: Recipe[], need: string, k?: number): Record<Axis, Pick[]>; // k default 3, per axis
export function formatFind(need: string, picks: Record<Axis, Pick[]>, all: Recipe[]): string; // markdown the guide returns
export const DEFAULTS: Record<Axis, string>; // used when nothing matches: { form: "explainer", look: "editorial-paper", motion: "fluid" }
```

**Task 1 verdict (approved with changes, see reviews (a)); this overrides the ranking bullets below where they differ:** index `name` (split on `-`) as well, apply a fixed light suffix stemmer (s/es/ies/ing/ed/ly) to the query and the documents, and compute idf per axis. `formatFind` always ends each axis with `Also on this axis:` and every other recipe's `axis/name (tags)`. An all-zero axis says "nothing matched; pick from the list" rather than presenting the default as a match. Raise the length bound to 10,000 characters. A hit in the 10-pair table needs a non-zero score. Add the review's 15 held-out needs as a test: each expected name appears in the top 3 or in the axis list.

**Ranking (default; follow the Task 1 verdict):**
- BM25 (k1 1.2, b 0.75) over lower-cased word tokens of `title`, `when` and `tags`, with tags counted twice. Drop a small stop-word list.
- Ties are broken by name.
- If an axis scores 0 for every recipe, return that axis's `DEFAULTS` recipe with `why: "a safe default; nothing matched"`.

**`formatFind` output:**
- one `## <Axis>` heading per axis;
- under it, one bullet per pick: `` `axis/name` — title: why ``;
- a "Combines well" line built from `pairs` among the picks;
- a closing line, verbatim: `These are options. Open one with aurora_guide({"recipe": "axis/name"}), or build your own way if you have a better idea.`

- [ ] **Step 1: Write the failing tests.** They run against `recipes()` once Task 5 lands; until then they run against a fixture list built in the test. Check these pairs (the expected recipe is in the top 3 on its axis):

| need | axis | expected |
|---|---|---|
| "explain how a V8 engine works" | form | `mechanism` |
| "kids explainer about the moon landing, playful" | look | `picture-book` |
| "rank laptops by what I care about" | form | `ranking` |
| "earthquakes over the last year on a map" | look | `seismograph` |
| "a landing page for a notes app" | form | `landing` |
| "technical drawing of how a bridge is built" | look | `blueprint` |
| "a dashboard I open every morning to see what is wrong" | form | `monitor` |
| "how much water do I use, with my own numbers" | form | `what-if` |
| "a data story about bike trips" | form | `story` |
| "scroll through a solar eclipse" | motion | `scroll-scrub` |

  Also test:
  - `findRecipes(all, "")`, `findRecipes(all, "qwzx")` and `findRecipes(all, "bachon ke liye chand")` each return exactly the `DEFAULTS` per axis, with no throw;
  - the same call twice gives identical output;
  - `formatFind(...)` contains the closing line verbatim and is under 6,000 characters.
- [ ] **Step 2: Run the tests and confirm they fail** with module not found.
- [ ] **Step 3: Implement `find.ts`.**
- [ ] **Step 4: Run the tests and confirm they pass.** The table cases that need real recipes are marked `test.todo` until Task 5, then turned on there.
- [ ] **Step 5: Commit** with `feat(recipes): deterministic discovery by requirement`.

---

### Task 4: Fluid foundation in the kit (pure parts)

**Files:**
- Create: `packages/renderer/sandbox/kit/fluid.ts`
- Create: `packages/renderer/test/fluid.test.ts`
- Modify: `packages/renderer/sandbox/kit/index.ts` (export the new names)

**Interfaces:**
- Produces, all exported from `aurora/kit`:

```ts
export const SPRINGS: {
  default: { type: "spring"; bounce: 0; duration: 0.4 };
  momentum: { type: "spring"; bounce: 0.2; duration: 0.4 };
  snappy: { type: "spring"; bounce: 0; duration: 0.25 };
  gentle: { type: "spring"; bounce: 0; duration: 0.6 };
};
export function project(velocity: number, decel?: number): number;      // decel default 0.998; px/s → px of travel
export function rubberband(overshoot: number, dim: number, c?: number): number; // c default 0.55; sign follows overshoot
export function relativeVelocity(v: number, current: number, target: number): number; // 0 when target === current
export function nearest(points: number[], value: number): number;
```

- [ ] **Step 1: Write the failing tests** with exact values:
  - `project(1000)` ≈ `499` (to 0.5);
  - `project(-1000)` ≈ `-499`;
  - `project(0) === 0`;
  - `rubberband(100, 400)` ≈ `(100*400*0.55)/(400+55)` ≈ `48.35`;
  - `rubberband(-100, 400)` ≈ `-48.35`;
  - `rubberband(0, 400) === 0`;
  - `relativeVelocity(200, 0, 100) === 2`;
  - `relativeVelocity(5, 10, 10) === 0`;
  - `nearest([0, 100, 200], 140) === 100`;
  - `SPRINGS.default` equals `{ type: "spring", bounce: 0, duration: 0.4 }`.
- [ ] **Step 2: Run** `npx vitest run packages/renderer/test/fluid.test.ts` and confirm it fails.
- [ ] **Step 3: Implement `fluid.ts`** (no imports) and add the exports to `index.ts`.
- [ ] **Step 4: Run it again and confirm it passes.**
- [ ] **Step 5: Commit** with `feat(kit): fluid spring presets and gesture math`.

---

### Task 5: Today's forms, looks and motions as recipes

These are text only, apart from the starters and skeletons below. Each recipe body is written from today's `forms.md`, `design-language.md`, `story.md` and the examples. Those files stay in place, and recipes link to them rather than replacing them.

**Files:**
- Create `packages/server/src/recipes/form/<name>/recipe.md` for: `story`, `explainer`, `mechanism`, `inspector`, `ranking`, `monitor`, `what-if`, `reference`, `landing`.
- Create `packages/server/src/recipes/look/<name>/recipe.md` for: `editorial-paper`, `blueprint`, `swiss-poster`, `seismograph`, `field-guide`, `brutalist`, `picture-book`, `cinematic-dark`, `sage-inspector`.
- Create `packages/server/src/recipes/motion/<name>/recipe.md` for: `fluid`, `scroll-scrub`, `stepped`, `draw-on`, `continuous`, `materialize`.
- Create starters for `look/editorial-paper/starter/`, `look/blueprint/starter/` and `look/seismograph/starter/`, each with `view.json` and `App.tsx`.
- Create skeletons for `form/{story,explainer,what-if,monitor,landing}/skeleton/Body.tsx`.
- Modify: `packages/server/test/recipes-find.test.ts` (turn the todos into tests)
- Create: `packages/server/test/recipes-content.test.ts`

**Recipe body shape** (every recipe uses these headings, in this order):
1. `# <title>`;
2. `## When it fits`;
3. `## How it works`: for a look, the palette, fonts, surface, materials, how components are styled, and the motion character; for a form, the layout and the reader's controls; for a motion, the kit parts and values;
4. `## Never`;
5. `## Make it yours`: what to change for the subject, so the recipe doesn't turn into a template;
6. `## Example`: which `examples/*.md` to open;
7. for looks with a starter only, `## Starter`: the replace map that `start` returns.

The `motion/fluid` recipe holds the Apple playbook in aurora's words:
- respond on press;
- interruptible animation;
- springs set by bounce and duration (the values in Global Constraints);
- velocity handoff, projection and rubber band;
- enter and exit along the same path;
- materials show hierarchy;
- tracking −0.02em on display type;
- reduced motion and transparency respected.

It names the kit parts from Tasks 4 and 8, and ends with the licence line.

**Starter contract:**
- A look's `view.json` is a whole view with `"id": "__ID__"`, `"title": "__TITLE__"` and `"summary": "__SUMMARY__"`. It has the look's `palette` and `fonts` and one section holding one `design` item (`display: "page"`) whose `files` are `{ "App.tsx": "__FILE__", "Body.tsx": "__BODY__" }`.
- The look's `App.tsx` provides the chrome, surface and type, and renders `<Body />` from `./Body.tsx` in its slot.
- A form's `Body.tsx` uses only tokens (`bg-page`, `text-ink`, `var(--s1)` and so on) and kit parts, so it fits any look.

- [ ] **Step 1: Write the failing tests** in `recipes-content.test.ts`:
  - every built-in recipe parses;
  - each axis has the names listed above;
  - every body has the six required headings, in order;
  - every `pairs`/`avoid` entry names an existing recipe;
  - every `kit` entry is a name exported by `packages/renderer/sandbox/kit/index.ts` (parse the export list from the file);
  - `forServer(body, true)` passes the hosted forbid list from `skill.test.ts`;
  - every body is under 12,000 characters;
  - `motion/fluid` contains `bounce: 0.2`, `0.998`, `0.55` and the licence line;
  - every starter has `view.json` (valid JSON, containing `__ID__`, `__TITLE__`, `__BODY__`) and `App.tsx` importing `./Body`;
  - every skeleton `Body.tsx` has `export default`.
- [ ] **Step 2: Run** `npx vitest run packages/server/test/recipes-content.test.ts` and confirm it fails.
- [ ] **Step 3: Write the recipes, starters and skeletons.** For each starter, take the look from its example's `App.tsx`, then strip the content down to a slot.
- [ ] **Step 4: Confirm the content tests and the Task 3 find table pass:** `npx vitest run packages/server/test/recipes-*.test.ts`.
- [ ] **Step 5: Commit** with `feat(recipes): today's forms, looks and motions as recipes, three starters, five skeletons`.

---

### Task 6: MCP surfaces (`aurora_guide` find and recipe, resources, prompt, instructions, `start`)

**Files:**
- Modify: `packages/server/src/mcp.ts`
- Create: `packages/server/src/recipes/start.ts`
- Modify: `packages/server/test/mcp.test.ts`
- Modify: `packages/server/test/hosted-mcp.test.ts`

**Interfaces:**
- Consumes: `recipes()` (Task 2), `findRecipes` and `formatFind` (Task 3), `forServer` (from `skill.ts`).
- Produces:

```ts
// start.ts
export function buildStarterView(all: Recipe[], a: { viewId: string; title: string; summary?: string; look: string; form?: string }):
  { view: unknown; replace: string } | { error: string };   // form default "explainer"; replace = the look's "## Starter" section
```

**Task 1 verdict (approved with changes, see reviews (b)):** `start`'s result never contains starter file text (under 2,000 characters). The replace map gives the design item id, file paths and verbatim anchors, each occurring exactly once in the built files (tested for every starter), plus an end-to-end `start` → `patch editFile` on an anchor → version 2. It proceeds only on a 404 from the existence check, and any other error is returned with no POST; prefer an atomic `ifAbsent` create on the server. Starters use inline data only, and `start` is tested on hosted for every starter.

- **`aurora_guide` input:** `{ file?: enum(GUIDE_PATHS), find?: string, recipe?: string }`. At most one of the three may be given; passing more than one is an error that says so.
  - `find` returns `formatFind(...)` passed through `forServer`.
  - `recipe` takes `"axis/name"` and returns its body passed through `forServer`, followed by `Starter: start({"look": "<name>", …})` when the recipe has a starter. An unknown name gives an error listing every `axis/name`.
  - With no arguments, the answer is as today, plus one added section: `## Recipes (optional)`, with one line on `find`, one on `recipe`, and the sentence `Recipes and starters are options; build from scratch whenever you have a better idea.`
- **Instructions:** append one line to `INSTRUCTIONS`: `Optional recipes (a form, a look, a motion) are there if you want them: aurora_guide({"find": "<what you are making>"}).`
- **Resources:** `registerResource` for:
  - `aurora://guide`, the main guide;
  - one `aurora://recipes/<axis>/<name>` per recipe, with mimeType `text/markdown`, the text passed through `forServer` for that server.
- **Prompt:** `registerPrompt("aurora", { description: "aurora's method and recipes" })` returns the main guide as one user message.
- **`start` tool:** registered on both local and hosted. Input is `{ viewId, title, summary?, look, form? }`.
  - It first `GET /api/views/<id>/status`. If the view exists, it returns `isError` with `"a view with id <id> already exists; pick a new id, or change it with patch"`.
  - Otherwise it builds the view with `buildStarterView` and `POST /api/views`, passing the result through `withHint`.
  - It then appends a text block with the replace map, plus `Change the content with patch/editFile; keep or drop anything in the starter.`
  - Description, verbatim: `Optional: render a working starter for a look (with a form's layout) to build on. You can always build with render instead.`
- The tools/list portable-schema wrapper stays as it is.

- [ ] **Step 1: Write the failing tests** (MCP in-memory client, as the existing `mcp.test.ts` does):
  - tools now number eleven locally (`start` added); the hosted list includes `start` and `aurora_guide`;
  - `aurora_guide({})` text contains `## Recipes (optional)` and is under 20,000 characters;
  - `aurora_guide({find: "kids moon landing playful"})` contains `look/picture-book` and the closing "These are options" line;
  - `aurora_guide({recipe: "motion/fluid"})` contains `bounce: 0.2`;
  - `aurora_guide({recipe: "look/nope"})` has `isError` and lists `look/blueprint`;
  - `aurora_guide({file, find})` together has `isError`;
  - every `find`/`recipe` result is under 40,000 characters;
  - hosted `aurora_guide({recipe: "look/seismograph"})` passes the forbid list;
  - `resources/list` includes `aurora://guide` and `aurora://recipes/motion/fluid`, and reading the latter equals the guide's recipe text;
  - `prompts/get("aurora")` returns the guide;
  - `buildStarterView(recipes(), {viewId: "x", title: "T", look: "blueprint", form: "monitor"})` returns a view that passes `ViewSchema`, has `id: "x"` and `title: "T"`, and whose `Body.tsx` equals the monitor skeleton;
  - `look: "nope"` and `form: "nope"` return errors listing names, and a look with no starter (`swiss-poster`) returns `{ error }` naming the looks that have one;
  - `start` against a test server: the first call returns a version and URL, and a second call with the same id is `isError` with `already exists`, leaving the view at version 1;
  - the `render` description and input schema are byte-identical to before (snapshot them in the test before changing the code).
- [ ] **Step 2: Run** `npx vitest run packages/server/test/mcp.test.ts packages/server/test/hosted-mcp.test.ts` and confirm they fail.
- [ ] **Step 3: Implement** `start.ts` and the `mcp.ts` changes. The recipe cache is module level, so the hosted per-request server doesn't re-read the disk.
- [ ] **Step 4: Run all server tests** with `npx vitest run packages/server` and confirm they pass.
- [ ] **Step 5: Commit** with `feat(mcp): recipes over MCP: find, recipe, resources, prompt, optional start tool`.

---

### Task 7: Skill files from the server (`/api/skill`, `aurora skill --from`), with recipes on disk

**Files:**
- Modify: `packages/server/src/skill.ts` (`generateSkillFiles` adds `recipes/index.md` and `recipes/<axis>/<name>.md`, using `recipes()`)
- Modify: `packages/server/src/skill/guide.md` (a short "Recipes (optional)" section; local text says to open `recipes/index.md`, hosted text says to use `aurora_guide({find})`)
- Modify: `packages/server/src/server.ts` (route `GET /api/skill`)
- Modify: `packages/server/src/cli.ts` (`aurora skill [--out <dir>] [--from <url>]`; key from env `AURORA_KEY`; usage line updated)
- Modify: `packages/server/test/skill.test.ts`, `packages/server/test/api.test.ts`, `packages/server/test/hosted-api.test.ts`
- Modify: `deploy/README.md` (one line: Claude Code users run `AURORA_KEY=… aurora skill --from https://aurora.kgai.pro`)

**Interfaces:**
- **`GET /api/skill`** returns `200 { files: Record<string,string> }`, generated as `generateSkillFiles({ hosted: core.hosted, maxRows: 12 })`.
  - Local mode: open, like the other local routes.
  - Hosted mode: behind the bearer key, like every hosted route except health and keys.
- **`--from <url>`:** fetch `<url>/api/skill`. Send `Authorization: Bearer $AURORA_KEY` when that variable is set, and never print it. Write each file as `writeSkill` does now. A non-200 response prints `aurora skill: <status> from <url>` and exits 1 without touching the folder.

- [ ] **Step 1: Write the failing tests:**
  - `generateSkillFiles()` has `recipes/index.md` listing every `axis/name` and `recipes/motion/fluid.md`;
  - the hosted variant passes the forbid list;
  - local `GET /api/skill` returns files containing `SKILL.md`;
  - hosted `GET /api/skill` without a key returns 401, and with a key returns the hosted text;
  - a CLI test runs `writeSkill(["--out", tmp, "--from", srv.url])` against the test server and the folder matches `/api/skill`;
  - against a URL returning 500, the folder is not created.
- [ ] **Step 2: Run the tests and confirm they fail:** `npx vitest run packages/server/test/skill.test.ts packages/server/test/api.test.ts packages/server/test/hosted-api.test.ts`.
- [ ] **Step 3: Implement.** Export `writeSkill` from `cli.ts` behind the existing `cmd` guard, so the test can import it, or move it to `skillCli.ts`.
- [ ] **Step 4: Run all server tests and confirm they pass.**
- [ ] **Step 5: Commit** with `feat(skill): skill files served by the server; aurora skill --from; recipes on disk`.

---

### Task 8: Fluid kit components and opt-in springs on existing parts

**Files:**
- Create: `packages/renderer/sandbox/kit/fluid-parts.tsx`
- Modify: `packages/renderer/sandbox/kit/Reveal.tsx` and `Grab.tsx` (opt-in props only)
- Modify: `packages/renderer/sandbox/kit/index.ts`
- Modify: `packages/server/src/skill/kit.md` (a "Fluid motion (optional)" section with each new part's props)
- Create: `packages/renderer/e2e/fluid.spec.ts`

**Interfaces:**
- Consumes: `SPRINGS`, `project`, `rubberband`, `relativeVelocity` and `nearest` (Task 4).
- Produces, exported from `aurora/kit`:

```ts
export function Draggable(p: { axis?: "x" | "y"; snaps?: number[]; bounds?: [number, number]; onSettle?: (v: number) => void; children: ReactNode }): JSX.Element;
  // on release: target = nearest(snaps, pos + project(v)) clamped to bounds; animate with SPRINGS.momentum and velocity = relativeVelocity(...)
  // past bounds while dragging: rubberband; a new press grabs it mid-flight from the live value
export function Press(p: { children: ReactNode; scale?: number }): JSX.Element;       // scale default 0.97, applied on pointer-down, SPRINGS.snappy
export function Materialize(p: { show: boolean; children: ReactNode }): JSX.Element;  // enter/exit along the same path: opacity, scale 0.96, blur 8px; SPRINGS.default
export function Pane(p: { level?: "thin" | "regular" | "thick"; className?: string; children: ReactNode }): JSX.Element;
  // backdrop-filter blur 12/24/40px over a token tint; solid --raised under prefers-reduced-transparency
export function useFluid(): { reduced: boolean; spring: (k?: keyof typeof SPRINGS) => object }; // reduced → { duration: 0 }
// Reveal gains `spring?: boolean | keyof typeof SPRINGS` (default undefined = today's tween). Stagger passes it through.
// Grab gains `momentum?: boolean` (default false): on release the clock coasts by project(velocity * rate) and settles with SPRINGS.momentum.
```

- [ ] **Step 1: Write the failing e2e tests** in `fluid.spec.ts`, using the `show`/`frame` helpers pattern from `kit.spec.ts`:
  - a `Draggable` with `snaps=[0,200,400]` flung quickly right from 0 settles at 400, not 200 (fast `page.mouse` moves, then read `onSettle` via `aurora.send` or a DOM readout);
  - a slow drag to 150 settles at 200;
  - dragging 100px past `bounds` shows less than 60px of travel;
  - pressing a `Press` scales it below 1 before the mouse is released;
  - `Materialize show={false}` leaves no visible element after 1 s;
  - with `emulateMedia({ reducedMotion: "reduce" })`, a `Reveal spring` child has `transform: none` on its first frame and `Materialize` toggles with no scale;
  - a view using today's `Reveal` with no `spring` prop renders the same `transition` as before (assert the computed animation reaches `opacity 1` in 0.6 ± 0.15 s).
- [ ] **Step 2: Build and run the tests, and confirm the new ones fail:** `npm run build -w @aurora/renderer && npx playwright test packages/renderer/e2e/fluid.spec.ts`.
- [ ] **Step 3: Implement** with `motion/react` (`useMotionValue`, `animate`, `useReducedMotion`). Read `prefers-reduced-transparency` with `matchMedia`. Update `kit.md`.
- [ ] **Step 4: Run the full suites** with `npm test && npx playwright test` and confirm they pass. That includes `kit.spec.ts`, `motion.spec.ts`, `examples.spec.ts` and the new tests.
- [ ] **Step 5: Commit** with `feat(kit): Draggable, Press, Materialize, Pane; opt-in springs on Reveal and Grab`.

---

### Task 9: Optional `recipe` field in the view, and starters that render

**Files:**
- Modify: `packages/spec/src/view.ts` (add `recipe` to `ViewSchema` and to `unknownFields`' known list)
- Modify: `packages/spec/test/` (its view schema test file)
- Modify: `packages/server/src/skill/guide.md` (one line in "The view": `recipe` is optional and only labels the page)
- Create: `packages/renderer/e2e/starters.spec.ts`

**Interfaces:**
- `recipe: z.object({ form: z.string().optional(), look: z.string().optional(), motion: z.string().optional() }).optional()` on the view. It has no other effect in this plan. Checks come in Plan B.

- [ ] **Step 1: Write the failing tests:**
  - a view with `recipe: {look: "blueprint"}` parses with no problems;
  - a view with `recipe: {look: 3}` gives one validation problem;
  - an old view with no `recipe` parses exactly as before (deep-equal to today's output);
  - in e2e, for each of the 3 starters × 5 skeletons, `buildStarterView` → `POST /api/views` → `status` reports no `error` and no `design:` warning after 3 s. Import `buildStarterView` and `recipes` from the server package, as other e2e tests import spec helpers.
- [ ] **Step 2: Run the tests and confirm they fail:** `npx vitest run packages/spec && npx playwright test packages/renderer/e2e/starters.spec.ts`.
- [ ] **Step 3: Implement the field,** and fix any starter or skeleton that gives a warning.
- [ ] **Step 4: Run** `npm test && npx playwright test` and confirm everything passes.
- [ ] **Step 5: Commit** with `feat(spec): optional recipe label on a view; every starter × skeleton renders clean`.

---

### Task 10: Release and check it live

- [ ] **Step 1:** Regenerate the local skill with `npm run aurora -- skill` and confirm `~/.claude/skills/aurora/recipes/index.md` exists.
- [ ] **Step 2:** Tag and push with `git tag v0.10.0 && git push origin main --tags`.
- [ ] **Step 3: Deploy.** On anchor, set `AURORA_VERSION=v0.10.0` in `~/aws-anchor/.env` and run `docker compose up -d --build aurora`. If the permission check blocks it, give Kush the exact `! ssh ubuntu@anchor '…'` command.
- [ ] **Step 4: Check it live** over hosted MCP with the bearer from `~/.claude.json`, never printed:
  - `tools/list` includes `start`;
  - `aurora_guide({find: "kids moon landing"})` returns picks;
  - `start({viewId: "recipes_smoke", title: "Smoke", look: "blueprint"})` returns a share URL that loads with HTTP 200.

  Then restart opencode on anchor (`docker restart jarvis-engine`) and confirm aurora is connected.
- [ ] **Step 5:** Report the live URLs to Kush and note that Plan B (the four new looks and the eval) is next.

---

### Task 11: Recipes first, freedom later (Kush, 2026-11-19)

Kush: "small models will focus on first few sentences, that should be about recipes and using them. Big models use more context so the ability to make what you want should be placed later so they only pick when the task requires them to."

Field evidence: in the Farq Hai side test, Haiku on the branch called `aurora_guide` first (as the instructions said) but never reached the late "Recipes (optional)" section, so it never used find/recipe/start.

**Files:**
- Modify: `packages/server/src/mcp.ts` (INSTRUCTIONS, `aurora_guide` input and default answer, DIGEST)
- Modify: `packages/server/src/skill/guide.md` (opening and step 1; the freedom sentence moves to the later Recipes section)
- Modify: `packages/server/src/recipes/find.ts` (a compact `formatPicks` for the top block)
- Modify: `docs/superpowers/specs/2026-11-19-recipes-design.md` (Decided: placement)
- Test: `packages/server/test/mcp.test.ts`, `packages/server/test/skill.test.ts`, `packages/server/test/recipes-find.test.ts`

**Interfaces:**
- `aurora_guide` input gains `need?: string`. `need` may be combined with nothing else. `file`, `find` and `recipe` keep their meaning, and a call with no arguments returns exactly today's default answer.
- `aurora_guide({need})` returns, in this order:
  1. a **top block** under 1,500 characters: the best pick per axis from `findRecipes(recipes(), need, 1)` as `` `axis/name` — title: why ``, followed by the exact next call. If the picked look has a starter and the picked form has a skeleton, that call is `start({…})` with look and form filled in. Otherwise it is `aurora_guide({"recipe": "look/<name>"})`;
  2. the main guide, as today.
- A no-match axis falls back to `DEFAULTS` and says so. Compact form: no "Also on this axis" lists. The whole answer stays under 20,000 characters.
- `formatPicks(need: string, picks: Record<Axis, Pick[]>, all: Recipe[]): string` lives in find.ts.

**Placement (the point of this task):**
- **INSTRUCTIONS: the first sentences are about recipes.** The opening line says what aurora is, then: call `aurora_guide` with `need` set to what you are making, and it hands you a recipe (form, look, motion) and usually a `start` call that renders a working page to edit. The existing method lines follow. The last line says: if the task needs something no recipe fits, build your own page with render; the guide's method explains how.
- **DIGEST** (the start of render's description) opens by pointing at `aurora_guide({need})` for a recipe and a starter. `render`'s input schema doesn't change.
- **guide.md:** right after the one-paragraph intro and before "The loop", add a short `## Start from a recipe` section of 3–4 lines on `need`, `start` and editing `content.ts`. Step 1 of the loop says the recipe's form and look are the default choice. The "build from scratch whenever you have a better idea" sentence moves to the later `## Recipes (optional)` section, renamed `## Building your own`, together with `find` and `recipe` for browsing.
- **Nothing is forced:** no check or error requires a recipe. A model can ignore the top block, and the no-argument call is unchanged.

- [ ] **Step 1: Write the failing tests.**
  - INSTRUCTIONS: its first two sentences contain `need` and `start`, and its last line contains "build your own".
  - `aurora_guide({need: "ukulele riff trainer"})` starts with the top block. The block contains one pick per axis and a `start(` or `aurora_guide({"recipe"` call, and is under 1,500 characters. The whole answer is under 20,000 characters on both servers.
  - `aurora_guide({})` is byte-identical to the answer before this task. Snapshot it before changing code.
  - `need` combined with `file` gives `isError`.
  - guide.md: `## Start from a recipe` comes before `## The loop`, and the freedom sentence appears only after it.
  - The hosted forbid list passes.
  - The SKILL.md word cap stays at 2,500. Trim elsewhere if needed.
  - The render input-schema snapshot is unchanged.
- [ ] **Step 2: Run the tests and confirm they fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test` and `tsc -p packages/server --noEmit`, and confirm both pass.
- [ ] **Step 5: Commit** with `feat(mcp): recipes first in instructions and guide; aurora_guide({need}) suggests a recipe and a start call`.
