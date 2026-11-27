import { readFileSync } from "node:fs";
import { allComponents } from "@aurora/spec";
import { recipes } from "./recipes/load.ts";
import { hasStarter, startCall } from "./recipes/start.ts";

// Triggering conditions only: what the skill does lives in its body, or agents follow the summary instead of the method.
const DESCRIPTION =
  "Use when a result is worth seeing rather than reading, or when the user asks to show, visualize, chart, diagram, mock up, explain visually or put something on the screen: data analyses over CSV/JSON/Parquet, how something works, how a system is built, landing pages, interactive explainers, simulations and games.";

const src = (p: string) => readFileSync(new URL(`./skill/${p}`, import.meta.url), "utf8").trimEnd();

/** A worked example: what it shows, the item to send, then every file in full. */
function example(dir: string, title: string, intro: string, item: Record<string, unknown>, files: string[], what: "item" | "view" = "item"): string {
  const lang = (f: string) => (f.endsWith(".tsx") ? "tsx" : f.endsWith(".ts") ? "ts" : f.split(".").pop());
  const body = files.map((f) => `### \`${f}\`\n\n\`\`\`${lang(f)}\n${src(`examples/${dir}/${f}`)}\n\`\`\``).join("\n\n");
  const head = `# Example: ${title}\n\n${intro}\n\n## The ${what}\n\n\`\`\`json\n${JSON.stringify(item, null, 2)}\n\`\`\`\n`;
  return files.length ? `${head}\nEach key in \`files\` holds the full text of the file below.\n\n## Files\n\n${body}\n` : head;
}

function components(): string {
  const sections = allComponents()
    .map((d) => `## \`${d.type}\`\n\n${d.doc.summary}\n\n${d.doc.guidance}\n\n\`\`\`json\n${JSON.stringify(d.doc.example).replace(/"(\/abs\/path\/[^"]+)"/g, (_, p: string) => `"<!--local-->${p}<!--/local--><!--hosted-->https://example.com/${p.split("/").pop()}<!--/hosted-->"`)}\n\`\`\``)
    .join("\n\n");
  return `# Components\n\nEach item's \`c\` is one of these; its \`type\` field picks it. Every example below is valid as written.\n\n${sections}\n`;
}

export type SkillOptions = {
  /** Text for hosted aurora: no look/profile/variants/events/compose, inline data, http(s) media only. */
  hosted?: boolean;
  /** Cut each example's inline dataset to this many rows (big ones blow past tool-result limits). */
  maxRows?: number;
};

/** Keep `<!--local-->…<!--/local-->` or `<!--hosted-->…<!--/hosted-->` spans for the server the text is for. */
export function forServer(text: string, hosted: boolean): string {
  let cut = false;
  const out = text.replace(/<!--(local|hosted)-->([\s\S]*?)<!--\/\1-->/g, (_, k: string, body: string) => {
    if ((k === "hosted") === hosted) return body;
    cut = true;
    return "";
  });
  return cut ? out.replace(/\n{3,}/g, "\n\n") : out;
}

let maxRows = Infinity; // set for the duration of one generateSkillFiles call (it is synchronous)

/** The skill as files, by path inside the skill folder: a short SKILL.md that holds the method, and detail it points to. */
export function generateSkillFiles(opts: SkillOptions = {}): Record<string, string> {
  maxRows = opts.maxRows ?? Infinity;
  try {
    return Object.fromEntries(Object.entries(skillFiles()).map(([p, t]) => [p, forServer(t, !!opts.hosted)]));
  } finally {
    maxRows = Infinity;
  }
}

const servedCache = new Map<boolean, Readonly<Record<string, string>>>();
/** The skill files `/api/skill` serves (inline datasets cut to 12 rows), generated once per hosted flag. */
export function servedSkillFiles(hosted: boolean): Readonly<Record<string, string>> {
  let files = servedCache.get(hosted);
  if (!files) servedCache.set(hosted, (files = Object.freeze(generateSkillFiles({ hosted, maxRows: 12 }))));
  return files;
}

/** recipes/index.md and one file per recipe (the body only: starters and skeletons arrive through the `start` tool). */
function recipeFiles(): Record<string, string> {
  const all = recipes();
  const lines = all.map((r) => `- \`${r.axis}/${r.name}\`: ${r.title}. ${r.when}${hasStarter(r) ? ` Has a starter: \`${startCall(r.name, all)}\`.` : ""}`);
  const index = `# Recipes\n\nA form, a look and a motion each suit a kind of page. They are options: build from scratch whenever you have a better idea. Open one at \`recipes/<axis>/<name>.md\`.\n\n${lines.join("\n")}\n`;
  return { "recipes/index.md": index, ...Object.fromEntries(all.map((r) => [`recipes/${r.axis}/${r.name}.md`, `${r.body.trimEnd()}\n`])) };
}

function skillFiles(): Record<string, string> {
  return {
    ...recipeFiles(),
    "SKILL.md": `---\nname: aurora\ndescription: ${JSON.stringify(DESCRIPTION)}\n---\n\n${src("guide.md")}\n`,
    "references/components.md": components(),
    "references/forms.md": `${src("forms.md")}\n`,
    "references/story.md": `${src("story.md")}\n`,
    "references/design-language.md": `${src("design-language.md")}\n`,
    "references/design-canvas.md": `${src("design-canvas.md")}\n`,
    "references/data.md": `${src("data.md")}\n`,
    "references/kit.md": `${src("kit.md")}\n`,
    "examples/mechanism.md": example(
      "mechanism",
      "3D mechanism (a V8 engine)",
      "A V8 engine explained as a **guided story**: a lit 3D scene built from `aurora/kit` (glass cylinders with pistons and glowing gas inside, a crankshaft you can grab and turn, labels on the parts) stays pinned while short steps scroll past. Each step's `story.state` tells the scene which cylinder to follow and which stroke to freeze on; the last one sets the whole engine running. A `Scrubber` with the strokes marked and the controls stay for exploring freely. The view has a `palette` from its subject (hot orange for combustion). Copy this shape for anything physical: a heart, a jet engine, a lock, a gearbox, the solar system. Write one step per moment that matters, two or three sentences each. `model.ts` holds the mechanism as pure functions of one number, `Engine.tsx` builds the 3D scene, and `App.tsx` reads the story and lays out the stage.",
      {
        v: 2, id: "v8", title: "How a V8 engine works", summary: "Eight pistons share one crankshaft. Each fires in turn, every 90° of rotation, so the crank is always being pushed.",
        palette: { accent: "#e8590c", series: ["#e8590c", "#2f6fdf", "#e0a106", "#8a8a85"] },
        sections: [
          { id: "cycle", title: "One cylinder, four strokes", layout: "story", items: [
            { id: "engine", c: { type: "design", framework: "react", files: { "App.tsx": "…", "Engine.tsx": "…", "model.ts": "…" } } },
            { id: "intake", c: { type: "text", md: "**Intake.** Follow cylinder 1. Its piston falls and the intake valve opens, drawing in air and fuel." }, story: { state: { cylinder: 1, stroke: 2 } } },
            { id: "compression", c: { type: "text", md: "**Compression.** Both valves shut. The piston rises and squeezes the mixture into a tenth of the space." }, story: { state: { cylinder: 1, stroke: 3 } } },
            { id: "power", c: { type: "text", md: "**Power.** The spark fires. Burning gas shoves the piston down, and the rod turns the crank. This is the only stroke that does work." }, story: { state: { cylinder: 1, stroke: 0 } } },
            { id: "exhaust", c: { type: "text", md: "**Exhaust.** The exhaust valve opens and the rising piston pushes the burnt gas out. Then it starts again." }, story: { state: { cylinder: 1, stroke: 1 } } },
            { id: "all", c: { type: "text", md: "**Eight at once.** Each cylinder runs the same four strokes, offset so one fires every 90°. Grab the crank and turn it yourself." }, story: { state: { play: true } } },
          ] },
          { id: "why", title: "Why a V8 feels smooth", layout: "grid", items: [
            { id: "note", c: { type: "callout", tone: "tip", title: "Always a push", md: "With four power strokes per turn of the crank, there is always a cylinder pushing, so the engine runs smooth even at low speed." } },
          ] },
        ],
      },
      ["App.tsx", "Engine.tsx", "model.ts"],
      "view",
    ),
    "examples/data-story.md": storyExample(
      "data-story",
      "a data story (bike trips, hour by hour)",
      "A story told with data and catalog components only, no design: an editorial look (warm paper, Fraunces over Source Serif, one burnt-orange accent). It opens on one enormous number from a query (`height: \"screen\"`), walks through the day with a pinned chart whose bars light up as each step names an hour (`story.focus`), slides through who is riding in a `reel`, lands the one point on an `ink` ground and ends with the full table to explore. Every number is a `{query.field|format}` placeholder, so nothing is typed by hand. Copy its shape for any finding in data; give it the look your subject needs.",
      [],
    ),
    "examples/cinematic.md": storyExample(
      "cinematic",
      "a cinematic 3D story (a solar eclipse)",
      "A dark, cinematic story: near-black stage, Space Grotesk, a warm accent for the sun. A 3D scene from `aurora/kit` sits behind the steps (a design defaults to `variant: \"behind\"`; the kit keeps the scene and panels clear of the steps). `model.ts` holds the moments as keyframes; `Sky.tsx` reads the live scroll value (`useScroll`) inside `useFrame` and interpolates between them, so the moon glides into line as the reader scrolls; `App.tsx` shows the step being read (`useScrollStep`). It ends on a full-screen number. Copy this for anything where motion is the explanation.",
      ["App.tsx", "Sky.tsx", "model.ts"],
    ),
    "examples/blueprint.md": storyExample(
      "blueprint",
      "a technical blueprint (how a suspension bridge hangs)",
      "A technical drawing that builds itself: deep blueprint blue, IBM Plex Mono labels, a yellow accent for the cable and the load. The story is `variant: \"split\"` with the steps on the right. `geometry.ts` holds the bridge as numbers and says when each part is drawn (in story steps); `Drawing.tsx` is one SVG whose strokes are revealed with `span(s.position, from, to)` from one animation loop, and once the load is on, dots run the force's path. Labels appear with their part and stay readable on a phone. It ends on an `accent` ground. Copy this for any process that is built, assembled or flows.",
      ["App.tsx", "Drawing.tsx", "geometry.ts"],
    ),
    "examples/ranking.md": storyExample(
      "ranking",
      "rank options by what matters to you (Swiss poster)",
      "A Swiss-poster page: near-white, black, one red, Archivo, hard rules and giant numerals. Four weights are `number` params the reader drags; the score is computed in SQL from them, so the list re-sorts live, and each bar is split by what earned the score. Copy it for any choice among options with trade-offs.",
      ["App.tsx"],
    ),
    "examples/quakes.md": storyExample(
      "quakes",
      "scrub through time and space (seismograph terminal)",
      "A phosphor-green terminal: black, VT323 over JetBrains Mono, scanlines. The day and a magnitude floor are params; a play button steps the day, a seismograph strip scrubs it, quakes in the last 30 days glow and the newest pulse (still under reduced motion). The whole year stays as faint dots so the pattern shows. Copy it for events over time and place.",
      ["App.tsx"],
    ),
    "examples/fieldguide.md": storyExample(
      "fieldguide",
      "look things up and compare (botanical field guide)",
      "A botanical plate: deep green, Cormorant Garamond italic over Karla, gold and pink. Specimens sit in a numbered grid with drawn leaves; a family filter and the picked specimen are params, search narrows the grid in the page, and the detail compares the pick with its family on a flavour wheel. Copy it for any catalogue people browse and compare.",
      ["App.tsx"],
    ),
    "examples/dial.md": storyExample(
      "dial",
      "explore a cycle (brutalist 24-hour dial)",
      "A brutalist page: acid yellow on black, Anton over Chivo Mono, blocky borders. A radial chart of the day stacks each hour by source; the reader drags the hand (the hour is a param, arrow keys work) or switches the season, and giant readouts follow. Copy it for anything cyclical: a day, a week, a year.",
      ["App.tsx"],
    ),
    "examples/water.md": storyExample(
      "water",
      "a personal what-if with a picture (picture-book tank)",
      "A picture-book page: sky blue, Fredoka over Nunito, bright layers. Each habit is a param set with chunky +/\u2212 buttons; litres are computed in SQL; a tank fills layer by layer against an average-person line. Copy it when the reader's own numbers decide the answer and a physical metaphor makes it land.",
      ["App.tsx"],
    ),
    "examples/inspector.md": storyExample(
      "inspector",
      "an inspector: one case through its steps, with the knob that decides them all (a spam filter)",
      "A whole-page design (`display: \"page\"`) built from the view's queries, with its own look (pale sage, Space Grotesk over IBM Plex, a dot-grid `Surface`). The reader picks an email in a `Picker` (a rail on desktop, a select on a phone), sees each rule that scored it as a running total in `Bars` with the cutoff drawn across, and drags the cutoff in the corner to see how many emails it catches. The pick and the cutoff are params the design sets with `useParamState`, so the queries re-run and `useQuery` brings the new rows. A second tab is the whole list in a `SearchTable`; clicking a row inspects it. Copy its shape for anything people want to understand case by case: a pipeline, a ranking, a pricing rule, a model's decision.",
      ["App.tsx"],
    ),
    "examples/tool.md": storyExample(
      "tool",
      "a what-if tool (when solar panels pay back)",
      "A tool with no data file: the fixed assumptions sit in a one-row `inline` dataset, the reader's own numbers are `number` params written into the sentence as `{{size}}` and `{{price}}`, and every result is a query over both, so the payback, the money and the chart move as the reader drags. The inputs and their result share the first row; the chart shows where the money crosses from loss to gain; a callout says what is assumed. Copy its shape for any what-if; give it the look your subject needs.",
      [],
    ),
    "examples/monitor.md": storyExample(
      "monitor",
      "a monitor that puts the exception first (cold rooms)",
      "A dense monitor (`density: \"compact\"`) opened every morning: a stable title; a summary and a callout whose sentences are built in SQL (`CASE WHEN … END AS headline`), so they name the room over its limit, or say all is clear when none is; the numbers beside a table sorted worst first; one line per room measured against its own limit, the exception in the accent and the rest muted, so nothing is averaged away. Readable column names come from quoted SQL aliases. Copy how it surfaces the exception; give it the look your subject needs.",
      [],
    ),
    "examples/elements.md": storyExample(
      "elements",
      "the element gallery (every style part, live, light and dark)",
      "One `display: \"page\"` design that shows every style part in `aurora/kit`: a short hero and a chapter index, then one chapter per look (Fluid, paper, neon, film, shared effects). Each chapter opens on a small composed scene in its style, then shows each part live with a one-line purpose and its props as copyable code. Each chapter wears its own look by re-setting the tokens (`--page`, `--ink`, `--accent`…) on its section, for both stages, so everything inside follows; a stage switch flips the whole page (it sets the same `dark` class aurora does, and parts that read colours once are remounted). Below are `App.tsx` (the frame, the hero, the per-chapter tokens) and `Gallery.tsx` (stage switch, chapter header, specimen, copyable code). Each chapter is its own file: `examples/elements-fluid.md`, `examples/elements-paper.md`, `examples/elements-neon.md`, `examples/elements-film.md`, `examples/elements-effects.md`. Open the one for the look you are using: it is the best example of its parts used well.",
      ["App.tsx", "Gallery.tsx"],
    ),
    "examples/elements-fluid.md": chapterExample("Fluid.tsx", "the element gallery, Fluid chapter", "An earbuds settings screen on a `mesh` Surface (Display, Card with Counters, Segmented with Materialize, Toggles, a pressable Card that opens a Sheet), then Display, Segmented, Toggle, Counter, Card, Pane, Draggable, Materialize, Press, Sheet and the mesh Surface one by one."),
    "examples/elements-paper.md": chapterExample("Paper.tsx", "the element gallery, paper chapter", "\"From seed to tree\": a PaperStack with pointer parallax, word-by-word cut title, torn hills and a puppet whose limbs swing on Pins, on a kraft (light) or night-card (dark) ground set on the chapter. Then Cutout edges, depth and jitter, a small PaperStack, a Pin with a slider and a cut-paper bar chart drawn with edgePath."),
    "examples/elements-neon.md": chapterExample("Neon.tsx", "the element gallery, neon chapter", "\"Night Drive\": a Stage whose Scene holds SynthSun, NeonGrid, faceted LowPoly mountains with a Neon crest, a Toon crystal ringed by tubes, and Bloom, with a NeonText headline and a glass panel. Then a bench: one 3D part at a time in a small Scene of its own, picked from a list that shows each part's props, and NeonText. Colours come from the chapter's CSS variables, read when the scene mounts."),
    "examples/elements-film.md": chapterExample("Film.tsx", "the element gallery, film chapter", "A theatre programme: a deco TitleCard, an amber Film whose Iris cuts between two drawn scenes (smoke stepping at 18 fps with useStepped), a projectionist's button in Press and an ornate closing card; the page around the screens is a printed programme by day. Then Film with each tint, TitleCard with each frame and an Iris on its own."),
    "examples/elements-effects.md": chapterExample("Effects.tsx", "the element gallery, shared effects chapter", "A sketchbook page: a title whose letters are re-placed by hand each frame (useStepped jitter) and a heron drawn in plain strokes inside Boil. Then useStepped at a chosen frame rate, Boil at three amounts, and a page Grain that is on only while the chapter is on screen."),
    "examples/explainer.md": example(
      "explainer",
      "interactive explainer (a car engine)",
      "One cylinder of a four-stroke engine as a 2D drawing, animated, with play/pause, next step and speed controls, a stage switcher that is also the legend, a current-step card and live readouts. Copy its panel and controls for a process with no physical shape (a network packet, a compiler, an algorithm); for anything physical use `examples/mechanism.md` instead. `model.ts` holds the mechanism as pure functions of one number, `Engine.tsx` draws it, and `App.tsx` lays out the drawing and the panel.",
      { id: "engine", span: 12, c: { type: "design", framework: "react", files: { "App.tsx": "…", "Engine.tsx": "…", "model.ts": "…" } } },
      ["App.tsx", "Engine.tsx", "model.ts"],
    ),
    "examples/landing.md": example(
      "landing",
      "landing page (a notes app)",
      "A complete landing page shown full screen: sticky nav, hero with a product mockup built from tokens, proof strip, feature cards, how it works, three pricing tiers, FAQ accordion, closing call to action and footer. It looks right in light and dark because it only uses tokens. Copy how it is built (sections as components, a mockup made from tokens), then give it a look and an order that fit the product.",
      { id: "page", span: 12, c: { type: "design", framework: "react", display: "page", files: { "App.tsx": "…", "Hero.tsx": "…", "Sections.tsx": "…" } } },
      ["App.tsx", "Hero.tsx", "Sections.tsx"],
    ),
  };
}

/** A whole story from examples/<dir>/view.json; a design's files are shown in full below the view. */
function storyExample(dir: string, title: string, intro: string, files: string[]): string {
  const view = JSON.parse(src(`examples/${dir}/view.json`)) as { sections: { items: { c: { type: string; files?: Record<string, string> } }[] }[] };
  for (const s of view.sections) for (const it of s.items) if (it.c.files) it.c.files = Object.fromEntries(Object.keys(it.c.files).map((k) => [k, "…"]));
  const sets = (view as { datasets?: Record<string, unknown> }).datasets ?? {};
  for (const d of Object.values(sets)) {
    const rows = (d as { inline?: unknown[] }).inline;
    if (Array.isArray(rows) && rows.length > maxRows) (d as { inline: unknown[] }).inline = [...rows.slice(0, maxRows), `… ${rows.length - maxRows} more rows like these`];
  }
  return example(dir, title, intro, view as unknown as Record<string, unknown>, files, "view");
}

/** One chapter of the element gallery: what it shows, then its file in full (it runs inside `examples/elements.md`'s view). */
function chapterExample(file: string, title: string, intro: string): string {
  return `# Example: ${title}\n\n${intro} It is one file of the design in \`examples/elements.md\`, imported by its \`App.tsx\`; \`Gallery.tsx\` there holds \`Chapter\`, \`Specimen\`, \`Parts\`, \`Code\` and \`Near\`.\n\n### \`${file}\`\n\n\`\`\`tsx\n${src(`examples/elements/${file}`)}\n\`\`\`\n`;
}

/** SKILL.md alone, for callers that only want the entry file. */
export function generateSkill(): string {
  return generateSkillFiles()["SKILL.md"];
}
