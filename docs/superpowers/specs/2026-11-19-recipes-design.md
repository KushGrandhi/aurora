# Recipes: aurora views beautiful out of the box, on any model

## Why

aurora already has good parts: a design sandbox with React, three.js, motion and d3; `aurora/kit` (Scene, materials, Stage, controls, Surface, data parts); a catalog; design checks; and a skill that every MCP agent can read through `aurora_guide`. What it lacks are **recipes**. A strong model can work out a design from the parts. A small model can't: the last eval (`docs/evals/2026-11-forms-diversity.md`) found that canvas-first guidance lifts Sonnet from 13/24 to 18/24 on quality, while Haiku ignored the guidance and built a catalog dashboard again. The conclusion there was that "Haiku needs something stronger than guidance." Kush's agents on hosted aurora, which are smaller models in opencode, Claude.ai and ChatGPT, are making trash.

Kush wants two things, in his words:

1. **Apple's design philosophy as the base**: the nature-like, physical motion of Apple's UX language. The reference is the playbook engineers have reverse-engineered from Apple's WWDC talks (mainly *Designing Fluid Interfaces*, 2018), as written up in Emil Kowalski's `apple-design` skill (github.com/emilkowalski/skills, MIT).
2. **Stylized skills a model picks from**: theme, animation and components, as separate plugins that the model discovers by querying with its requirement. This absorbs the 17 animation styles from the reel Kush shared (Dark Pixel Grunge, Stick Figure Story, Paper Cut-out Puppet, HD Pixel Sprite 3D, Cardboard Diorama, Minimal Counter Story, Hand Puppet Theatre, Whiteboard Explainer, Pixel Art, Limited Animation, Low-Poly Neon 3D, Woodcut Print, Sketchnote, Colored Shadow Puppetry, Stop-Motion Clay, Silent Film, Paper Craft) alongside the page forms aurora already knows.

"We have the ingredients but we don't have the recipes for any model to make a beautiful aurora out of the box."

## Success

**The bar:** Claude Haiku is connected to aurora over MCP only and given a one-line request with no example to copy. It builds a page Kush would show off. Kush confirmed this bar. A small local model through Ollama is **measured and reported, not held to the bar** (Kush's answer). Sizes are set for Haiku, not for an 8–32k context window.

**Measured (my call):** use a fixed set of 8 one-line requests that cover different forms and subjects (a mechanism, a data finding, a what-if, a landing page, a kids' explainer, a monitor, a history, a game-like toy). Run each on Haiku, on one local model, and on Sonnet as the reference, both before and after this work. A blind judge then scores form and quality out of 6 from desktop and phone pictures, using the existing eval rubric. Success means Haiku scores at least 5/6 on quality for at least 6 of the 8 requests, and no request regresses for Sonnet. The local model's scores are reported next to them with no pass mark. Results go in `docs/evals/` like the earlier evals.

## Principle: an option, not a replacement

Kush: "EVERything is amazing, but it should be an option and way of doing things than replacing existing systems." Recipes, starters and the fluid kit parts are **an added path**. Everything aurora has today stays and keeps working the same way: the guide's method, the catalog, designing a page from scratch, the examples, and the current kit parts and their motion. Recipes are offered. No model is made to use them, and a stronger model that has a better idea can ignore them and build its own page.

## Goals

1. **A fluid foundation available to every view.** Apple's motion and material rules are added to the kit as new parts and opt-in options, so a model that uses them gets the rules without having to know them. Existing parts keep their current behaviour. The rules are:
   - springs, not fixed durations;
   - every animation can be interrupted and starts from the live on-screen value;
   - velocity carries over when a drag is released;
   - momentum is projected to the landing point;
   - rubber-banding past an edge;
   - feedback on press;
   - enter and exit along the same path;
   - materials and depth that show hierarchy;
   - size-specific type tracking;
   - reduced motion and reduced transparency respected.
2. **Recipes on three axes the model combines**, each a self-contained plugin:
   - **Form:** what the page does and how it is laid out (story, explainer, inspector, ranking, monitor, what-if, reference, landing, mechanism). These exist today as `forms.md` and the examples; they become recipes.
   - **Look:** theme and art direction. It covers palette, fonts, surface, materials, how components are styled, what the look must never do, and a starter. The 17 reel styles plus the looks aurora's examples already use (editorial paper, blueprint, Swiss poster, seismograph terminal, botanical field guide, brutalist dial, picture-book) plus **Fluid**, the Apple-clean default.
   - **Motion:** fluid springs (the default), scroll-scrubbed story, stepped or limited animation (8 to 12 frames a second with a slight jitter between frames), draw-on strokes, continuous mechanism or simulation, and materialize or morph.
3. **Discovery by requirement.** A model states its need, for example "explain the moon landing to kids, playful". `aurora_guide` returns the two or three best recipes on each axis, with one line on why each fits and which ones combine well. The model then opens the ones it picks.
4. **Optional starters that work as delivered.** Each look offers a complete, working starter: design files that render as delivered, styled in that look and built on the fluid foundation. A model may render a starter and replace its content. This is the "stronger than guidance" path for small models, since changing a beautiful thing is easier than inventing one. It is never required: the guide presents it as one way to begin, next to building from scratch.
5. **The kit grows only where recipes need it.** Every new kit part exists because a recipe uses it. Candidates:
   - spring presets and hooks;
   - draggable with velocity handoff, projection and rubber-banding;
   - a materialize transition;
   - glass chrome levels;
   - stylized 3D materials: paper, card, clay, felt, neon and toon;
   - effects: pixelate, bloom, outline and grain;
   - a stepped clock with jitter;
   - SVG filter parts: sketchy line, woodcut and halftone hatching, and film;
   - new surfaces.
6. **The main guide gains recipes; it doesn't lose its method.** SKILL.md keeps the loop, forms, art direction and checklist. It adds the fluid foundation in aurora's own words and a short section on finding, picking and combining recipes, offered as an option. It may be tightened, but nothing a model relies on today is removed.
7. **Recipes reach every model from the server itself.** Any MCP client connected to hosted aurora, whether Claude.ai, ChatGPT, opencode or a local model, gets the whole recipe system over MCP with no files on its machine. Files on disk are only a convenience copy (see Decided).

## Non-goals

- Pixel-exact copies of Apple's apps, SF Pro, or Liquid Glass refraction. We take the principles and values, not Apple's assets. Fonts stay Google Fonts.
- Recreating the reel's own animations. We build our own looks with similar names and techniques.
- Video export. That is HyperFrames' job.
- A recipe marketplace, versioning, or remote recipe fetching.

## Anti-goals (a failure even if it works)

- **A breaking change** to the view format, the sandbox, the kit or existing views. Every existing view renders as before, motion included.
- **Forcing a path.** No tool, check or instruction requires a recipe or a starter. A page built from scratch is never warned for not using one.
- **Replacing what works.** The catalog, the from-scratch method and the existing guide stay first-class.
- **Recipes that turn into templates.** If every Haiku page in a look comes out identical, recipes have replaced one sameness with seventeen. Starters show how a look works; recipes say what to change for the subject.
- **Motion that fights the reader**:
  - animation over text;
  - full-viewport loops near 0.2 Hz;
  - bounce on things nobody threw;
  - motion that ignores `prefers-reduced-motion`.
- **Network access from the sandbox.** No CDN, and every new library is bundled offline.
- **A guide too big to read.** No single `aurora_guide` result exceeds about 25k tokens, and the default answer stays short.
- **Hosted and local drifting apart.** Every recipe reads correctly on both servers, using the existing `<!--local-->`/`<!--hosted-->` mechanism.

## Constraints

- **Sandbox:**
  - React 18, `@react-three/fiber` v8 and drei v9;
  - `motion` v12, whose springs take `bounce` and `duration` and accept a starting `velocity`;
  - no network;
  - design files total 2 MB at most.
- **Hosted:** datasets are inline only, there is no `look`, `profile`, `variants` or `events`, and requests are capped at 4 MB.
- **Size:** tool results must fit client limits. Claude Code warns at about 10k tokens and truncates at about 25k. Recipes are sized for Haiku against those limits; there is no separate budget for small local models, since they are only measured.
- **Sources:**
  - **Licences:** the Apple-design material is adapted from an MIT-licensed skill, so its notice ships with the recipe that adapts it. The skill files themselves come from `generateSkillFiles()`, which feeds both `aurora skill` and `aurora_guide`.
  - **Citations:** where a recipe cites Apple, it cites the WWDC talks, not leaked or proprietary material.
- **Process:** any choice of technology goes through the discriminator review rule: new libraries, the discovery ranking method, and changes to the spec format.

## Decided

- **Apple's foundation applies under every look, including the stylized ones** (Kush confirmed). A look can change the character of motion: stop-motion steps at 12 frames a second, and a silent film flickers. It never removes interruptibility, feedback on press, or reduced-motion support.
- **Discovery is done in `aurora_guide`** (Kush confirmed). It is queried with the requirement and returns ranked recipes per axis.
- **Recipes are three axes, form × look × motion**, each a separate plugin the model combines (from Kush's "theme, the animation, the components to pick").
- **Recipe packaging (my call):** each recipe is a folder holding:
  - a markdown file with front matter: name, axis, when to use it (the text discovery matches against), pairs-well-with, avoid-with, and the kit parts it needs;
  - for a look, a working starter.

  Built-in recipes live in the repo next to the skill sources. Extra recipe packs can be dropped into a configured folder and are picked up at server start; this is the "plugin" part. **The server is the source of truth (Kush).** Recipes are served by aurora itself over MCP, so a model connected only to hosted aurora has all of them:
  - `aurora_guide` answers queries by requirement and opens any recipe;
  - the server's MCP `instructions` tell every client that recipes exist and how to ask for them;
  - recipes are also listed as MCP resources (and the main guide as a prompt) for clients that read those, with the same text.

  Files on disk are optional. The existing `aurora skill` command can write a copy, fetched from the server it points at (including `--hosted`), for clients like Claude Code that load skills from disk. Install-time setup for a client (the MCP config snippet aurora prints for Claude Code, opencode and others) may embed or fetch the skill at that moment, so it matches the server. Nothing depends on that copy; the MCP path alone is complete. Locally the copy lives under the one aurora skill folder, not as dozens of separate skills.
- **The view can name its recipes (my call):** an optional, never required field like `"recipe": {"form": "story", "look": "paper-cutout", "motion": "stepped"}`. It is non-breaking. When present, it lets design checks hold a page to its look (its surface, fonts and motion character) and lets the gallery group pages.
- **The order of work (my call):**
  1. The foundation in the kit, recipe packaging, discovery, the SKILL.md rewrite, and the existing forms and looks turned into recipes.
  2. Four new looks chosen to stretch different parts of the kit: Fluid (Apple default), Paper Cut-out, Low-Poly Neon 3D and Silent Film. Then a Haiku eval.

  **Correction (Kush, 2026-11-19):** step 1 shipped plumbing and prose recipes over the old kit, which is backwards. Elements come first: build each style's UX elements as real kit parts, then write recipes as compositions of them (plan `2026-11-19-recipes-b-elements.md`). Nothing is pushed until Kush has seen the work.
  3. The remaining reel looks, guided by what the eval showed.

  The drop-in pack folder comes in step 1 because it is only a loader.

- **Starters are optional and arrive by name, not as text (Kush: optional; mechanism my call, checked by the discriminator review).** A model that wants one doesn't copy starter files through its context. A new `start` tool, or an equivalent the review prefers, takes a view id, a title, a look and a form. It renders that look's starter on the server and returns the view, its version and a short map of what to replace. The model then changes the content with `patch` and `editFile`. `render` stays exactly as it is, and the guide offers `start` as one way in, never the only one. A recipe's text also explains its look well enough to build from scratch. This adds no field to the view format. Starter files come from the same source as the recipe text, so hosted and local stay the same.
- **A look's starter is a shell that holds any form (my call).** The starter carries the look's chrome, type, surface, materials and motion character, plus a slot. Form recipes supply small layout skeletons (story, explainer, monitor, what-if and so on) that fill the slot in any look. So the pieces are N looks plus M form skeletons, not N×M starters, and no look locks a page into one layout.
- **The fluid foundation is added beside the existing kit, not swapped in (follows Kush's principle).** New spring presets, hooks and parts are added, and existing parts like `Reveal`, `Stagger`, `Grab` and `Stage` get an opt-in spring option. Their defaults and motion are unchanged, so existing views render exactly as before.
- **What a recipe pack may contain (my call):** markdown plus starter or skeleton design files that use only kit parts and libraries already bundled. Packs never bring code that has to be bundled at runtime. The operator sets the pack folder: one per server, with no per-user packs on hosted. Hosted and local load packs the same way.
- **The eval runs where Kush's agents run (my call).** That is hosted aurora over MCP, with no `look` tool and inline data only. Haiku runs through Claude Code with the local skill removed, and the local model runs through opencode on anchor. Data requests come with small inline datasets in the prompt.
- **The discriminator review is an independent agent, not a gate for Kush** (his standing rule). It runs before new libraries, the ranking method and the `start` tool are built, and its verdict and evidence are recorded in the plan.
- **Placement: recipes first, building your own later (Kush, 2026-11-19).** Small models read only the first few sentences, so recipes lead the server instructions and the opening of the guide: `aurora_guide({"need": …})` returns the best recipe per axis and the next call (usually `start`) above the guide. Building your own is described later, for models that read further and only when the task needs it. Nothing enforces either: no check or error requires a recipe, and the no-argument guide is still the plain method.

## Left to the builder

- The exact recipe text, names and front-matter fields beyond those named above.
- How discovery ranks recipes, chosen through the discriminator rule. It must be free, local and deterministic: no paid embeddings.
- Kit API names and signatures, and which candidate parts are actually needed by the first four looks.
- How each starter looks, within its recipe.
- The 8 eval requests and the choice of local model (the best free model that handles tool calls well), plus the judge prompt, extending the existing rubric.
- Which design checks to add for recipe consistency and motion. They are warnings only, like the existing checks, and apply only to views that name a recipe.
