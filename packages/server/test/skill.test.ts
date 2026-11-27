import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { fontEntry } from "@aurora/spec";
import { allComponents } from "@aurora/spec";
import { forServer, generateSkill, generateSkillFiles, servedSkillFiles } from "../src/skill.ts";

const files = generateSkillFiles();
const skill = files["SKILL.md"];
const all = Object.values(files).join("\n");

test("SKILL.md has frontmatter whose description says only when to use it", () => {
  expect(skill.startsWith("---\nname: aurora\ndescription: \"Use when ")).toBe(true);
  expect(generateSkill()).toBe(skill);
});

test("SKILL.md stays short: the method, with detail in the files it points to", () => {
  // 2,500: the optional recipes section (about 50 words) took the old 2,400 bound past its edge.
  expect(skill.split(/\s+/).length).toBeLessThan(2500);
  for (const s of ["## The loop", "## Build a page (the default)", "## Catalog components", "## Art direction, in brief", "## Before you finish"]) expect(skill).toContain(s);
});

test("SKILL.md puts recipes first: Start from a recipe before the loop; the freedom sentence only under Building your own", () => {
  for (const text of [skill, generateSkillFiles({ hosted: true })["SKILL.md"]]) {
    const start = text.indexOf("## Start from a recipe");
    expect(start).toBeGreaterThan(-1);
    expect(start).toBeLessThan(text.indexOf("## The loop"));
    const own = text.indexOf("## Building your own");
    expect(own).toBeGreaterThan(text.indexOf("## The loop"));
    expect(text.split("better idea").length).toBe(2);
    expect(text.indexOf("better idea")).toBeGreaterThan(own);
    expect(text).toMatch(/1\. \*\*Choose the form, then its look\.\*\*[^\n]*recipe/);
  }
});

test("every file SKILL.md or a reference points to is in the skill, and every file is pointed to", () => {
  const mentioned = new Set([...all.matchAll(/`((?:references|examples)\/[\w-]+\.md)`/g)].map((m) => m[1]));
  for (const p of mentioned) expect(Object.keys(files)).toContain(p);
  // SKILL.md names every file, or a file it names does (the element gallery's chapters: SKILL.md has no words to spare)
  const named = (p: string) => skill.includes(`\`${p}\``) || Object.entries(files).some(([q, t]) => q !== p && skill.includes(`\`${q}\``) && t.includes(`\`${p}\``));
  for (const p of Object.keys(files)) if (p !== "SKILL.md" && !(p.startsWith("recipes/") && p !== "recipes/index.md")) expect(named(p), p).toBe(true);
  for (const ch of ["fluid", "paper", "neon", "film", "effects"]) expect(files["examples/elements.md"]).toContain(`\`examples/elements-${ch}.md\``);
});

test("the element gallery is a valid page view whose files are the files shown, every chapter in its own guide file", async () => {
  const { ViewSchema } = await import("@aurora/spec");
  const view = JSON.parse(readFileSync(new URL("../src/skill/examples/elements/view.json", import.meta.url), "utf8"));
  const r = ViewSchema.safeParse(view);
  expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
  const c = view.sections[0].items[0].c;
  expect(c.display).toBe("page");
  const disk = readdirSync(new URL("../src/skill/examples/elements/", import.meta.url)).filter((f: string) => f.endsWith(".tsx"));
  expect(Object.keys(c.files).sort()).toEqual(disk.sort());
  for (const [f, text] of Object.entries(c.files)) {
    expect(text, f).toBe(readFileSync(new URL(`../src/skill/examples/elements/${f}`, import.meta.url), "utf8"));
    expect((text as string).split("\n").length, f).toBeLessThan(400);
    expect(text as string, f).not.toMatch(/https?:\/\/|fetch\(/);
  }
  for (const f of ["App.tsx", "Gallery.tsx"]) expect(files["examples/elements.md"]).toContain(`### \`${f}\``);
  for (const [md, f] of [["fluid", "Fluid.tsx"], ["paper", "Paper.tsx"], ["neon", "Neon.tsx"], ["film", "Film.tsx"], ["effects", "Effects.tsx"]]) expect(files[`examples/elements-${md}.md`]).toContain(`### \`${f}\``);
  // every kit part the gallery shows is one kit/index.ts exports
  const kit = readFileSync(new URL("../../renderer/sandbox/kit/index.ts", import.meta.url), "utf8");
  for (const name of ["Display", "Segmented", "Toggle", "Counter", "Card", "Pane", "Press", "Draggable", "Materialize", "Sheet", "Cutout", "PaperStack", "Pin", "edgePath", "Neon", "Toon", "LowPoly", "NeonGrid", "Bloom", "SynthSun", "NeonText", "Film", "TitleCard", "Iris", "useStepped", "Boil", "Grain"]) {
    expect(kit, name).toMatch(new RegExp(`\\b${name}\\b`));
    expect(Object.values(c.files).join("\n"), name).toMatch(new RegExp(`\\b${name}\\b`));
  }
});

test("components reference documents every component with a valid example", () => {
  const md = files["references/components.md"];
  for (const def of allComponents()) {
    const section = md.slice(md.indexOf(`## \`${def.type}\``));
    expect(section.length).toBeLessThan(md.length + 1);
    const json = section.match(/```json\n([\s\S]*?)\n```/)![1];
    expect(JSON.parse(json)).toEqual(def.doc.example);
  }
});

test("both ways to deliver and every patch op are documented", () => {
  expect(skill).toContain(".aurora/views/");
  expect(skill).toContain("`patch`");
  expect(skill).toContain('"ops"');
  for (const op of ["set", "addSection", "removeSection", "moveSection", "add", "update", "replace", "remove", "move", "editFile", "deleteFile", "addQuery", "addDataset", "addParam", "removeParam"]) expect(all).toContain(`\`${op}\``);
});

test("data reference covers datasets, query rules and filters", () => {
  const md = files["references/data.md"];
  for (const s of ["`profile`", "addParam", "removeParam", "$name_min", "$name_max", "$name_from", "$name_to", "($region IS NULL OR region = $region)"]) expect(md).toContain(s);
  expect(md).toMatch(/displayed, never generated/i);
});

test("design canvas reference covers files, bridge, iteration and known mistakes", () => {
  const md = files["references/design-canvas.md"];
  for (const s of ['display: "page"', "editFile", "`variants`", "aurora.send", "`events`", "waitMs", "Math.max(0, Math.min(0.05"]) expect(md).toContain(s);
  for (const lib of ["react", "motion", "lucide-react", "three", "d3", "gsap"]) expect(md).toContain(lib);
});

test("design language names every token the sandbox defines", () => {
  const md = files["references/design-language.md"];
  for (const t of ["page", "surface", "raised", "ink", "ink-2", "muted", "hair", "line", "accent", "good", "bad", "warn", "s1", "shadow-card"]) expect(md).toContain(t);
});

test("examples include every source file in full", () => {
  for (const [name, dir] of [["examples/explainer.md", "explainer"], ["examples/landing.md", "landing"]] as const) {
    const sources = readdirSync(new URL(`../src/skill/examples/${dir}/`, import.meta.url));
    for (const f of sources) expect(files[name]).toContain(`### \`${f}\``);
  }
});

// Examples teach by being copied: one raw color or `dark:` in them and every design built from them breaks in a theme.
const RAW = /\b(?:slate|gray|zinc|neutral|stone|indigo|sky|blue|red|green|amber|emerald|violet|fuchsia|pink)-\d{2,3}\b|\bdark:|#[0-9a-fA-F]{3,6}\b|\b(?:bg|text)-(?:white|black)\b/;
test("examples and component docs use tokens, never raw colors", () => {
  const code = [...files["examples/explainer.md"].matchAll(/```tsx?\n([\s\S]*?)```/g), ...files["examples/landing.md"].matchAll(/```tsx?\n([\s\S]*?)```/g)].map((m) => m[1]);
  for (const c of code) expect(c.replace(/text-white/g, "")).not.toMatch(RAW);
  for (const t of ["design", "custom"]) {
    const ex = JSON.stringify(allComponents().find((d) => d.type === t)!.doc.example).replace(/text-white/g, "");
    expect(ex).not.toMatch(RAW);
  }
});

test("the skill routes mechanisms to a 3D kit recipe", () => {
  expect(skill).toContain("examples/mechanism.md");
  expect(skill).toContain("aurora/kit");
  expect(skill).toContain('"story"');
  expect(all).not.toContain("Draw visuals with SVG");
});

test("kit reference documents every kit export", () => {
  const md = files["references/kit.md"];
  for (const name of ["Scene", "Metal", "Glass", "Glow", "Paint", "useToken", "Label", "Stage", "Panel", "Stat", "useClock", "ControlBar", "Scrubber", "Grab", "useFocus", "useStory", "useParam", "useScroll", "span", "useScrub", "useScrollStep", "Reveal", "Stagger", "PhaseDial", "Legend"]) expect(md).toContain(`\`${name}\``);
});

test("kit reference documents the Paper cut-out elements", () => {
  const md = files["references/kit.md"];
  for (const name of ["Cutout", "PaperStack", "Pin", "edgePath"]) expect(md).toContain(`\`${name}\``);
  for (const s of ["torn", "deckle", "jitter", "parallax", "depth"]) expect(md).toContain(s);
});

test("kit reference documents the Fluid elements and the mesh surface", () => {
  const md = files["references/kit.md"];
  for (const name of ["Display", "Segmented", "Toggle", "Sheet", "Counter", "Card"]) expect(md).toContain(`\`${name}\``);
  expect(md).toContain("`mesh`");
});

test("the mechanism example is a guided story: a pinned kit scene driven by steps, in the subject's colours", () => {
  const md = files["examples/mechanism.md"];
  expect(md).toContain('from "aurora/kit"');
  expect(md).toContain('"layout": "story"');
  expect(md).toMatch(/"story": \{[^}]*"state"/);
  expect(md).toContain('"palette"');
  expect(md).toContain("useStory");
  expect(md).toContain("Scrubber");
  expect(md).toContain("Grab");
  for (const f of readdirSync(new URL("../src/skill/examples/mechanism/", import.meta.url))) expect(md).toContain(`### \`${f}\``);
});

test("design-canvas lists the 3D libraries and the design-check warnings", () => {
  const md = files["references/design-canvas.md"];
  for (const s of ["@react-three/fiber", "@react-three/drei", "aurora/kit", "text overflows its box", "a 3D scene is shown in a card", "the drawing is flat boxes and lines", "many small boxed panels"]) expect(md).toContain(s);
});

test("the mechanism example's view is valid exactly as written (copied views must not start with errors)", async () => {
  const { ViewSchema } = await import("@aurora/spec");
  const { validateView } = await import("@aurora/engine");
  const json = files["examples/mechanism.md"].match(/## The view\n\n```json\n([\s\S]*?)```/)![1];
  const view = ViewSchema.parse(JSON.parse(json));
  const { problems } = validateView(view, { queryRows: new Map(), querySql: new Map() });
  expect(problems.filter((p) => p.severity === "error")).toEqual([]);
});

test("the skill shapes a story and chooses a look before picking components", () => {
  const story = files["references/story.md"];
  for (const s of ["The one sentence", "Never name them on the page", "The hook", "The signature moment", "The ending"]) expect(story).toContain(s);
  expect(skill.indexOf("references/forms.md")).toBeLessThan(skill.indexOf("## Build a page"));
  // canvas first: the page comes before the catalog
  expect(skill.indexOf("## Build a page")).toBeLessThan(skill.indexOf("## Catalog components"));
  const art = files["references/design-language.md"];
  for (const s of ["Decide a direction before you build", "Don't repeat yourself", "## The guardrails", '"page"', '"ink"']) expect(art).toContain(s);
  // the old fixed recipes are gone: no single entrance or type scale imposed on every view
  expect(art).not.toContain("Enter: fade and rise");
  expect(art).not.toContain("Use these and nothing in between");
});

test("every font the skill suggests is a real Google Fonts family", () => {
  const md = files["references/design-language.md"];
  const table = md.slice(md.indexOf("| Mood |"), md.indexOf("\n\n", md.indexOf("| Mood |")));
  const names = table.split("\n").slice(2).flatMap((row) => row.split("|").slice(2, 4).flatMap((c) => c.split(",").map((s) => s.trim()).filter(Boolean)));
  expect(names.length).toBeGreaterThan(30);
  for (const n of names) expect(fontEntry(n)?.family, n).toBe(n);
  for (const n of ["Fraunces", "Inter", "JetBrains Mono", "Caveat"]) expect(fontEntry(n)).toBeTruthy();
});

test("the reference stories are valid views, each with its own look", async () => {
  const { ViewSchema } = await import("@aurora/spec");
  const looks = new Set<string>();
  for (const dir of ["data-story", "cinematic", "blueprint", "tool", "monitor", "inspector", "ranking", "quakes", "fieldguide", "dial", "water"]) {
    const view = JSON.parse(readFileSync(new URL(`../src/skill/examples/${dir}/view.json`, import.meta.url), "utf8"));
    const r = ViewSchema.safeParse(view);
    expect(r.success, `${dir}: ${JSON.stringify(r.error?.issues)}`).toBe(true);
    // stories are immersive; a monitor or a tool is not (forms.md)
    expect(!!view.immersive, dir).toBe(["data-story", "cinematic", "blueprint"].includes(dir));
    looks.add(`${view.palette.page}|${view.fonts.display}`);
    // the files shown in the skill are the files the view runs
    for (const s of view.sections) for (const it of s.items) for (const [f, text] of Object.entries(it.c.files ?? {})) expect(text, `${dir}/${f}`).toBe(readFileSync(new URL(`../src/skill/examples/${dir}/${f}`, import.meta.url), "utf8"));
    expect(files[`examples/${dir}.md`]).toContain("## The view");
  }
  expect(looks.size).toBe(11);
});

test("the form comes from the reader's job: many forms, blended, not one default", () => {
  const forms = files["references/forms.md"];
  for (const f of ["**Answer**", "**Story**", "**Explainer**", "**Monitor**", "**Explorer**", "**Comparison**", "**Tool**", "**Reference**", "**Pitch**", "## Blend when it serves the reader"]) expect(forms).toContain(f);
  // no rule that sends every bigger request to a story
  expect(skill).not.toContain("Anything bigger than a one-number answer is a story");
  expect(files["references/story.md"]).not.toMatch(/"visualize".*gets a story/);
});

test("tool names are bare: the mcp__ prefix differs on every client", () => {
  expect(all).not.toContain("mcp__");
});

test("no local/hosted markers survive in either text", () => {
  for (const hosted of [false, true]) expect(Object.values(generateSkillFiles({ hosted })).join("\n")).not.toMatch(/<!--\/?(local|hosted)-->/);
});

test("hosted text never sends the agent to a tool or route hosted aurora lacks", () => {
  const hosted = generateSkillFiles({ hosted: true });
  for (const [p, text] of Object.entries(hosted)) {
    for (const bad of [/`(look|profile|variants|events|compose)`/, /localhost/, /\.ndjson/, /\/abs\//, /\.aurora\/views/, /absolute (local )?path/]) expect(text, `${p} matches ${bad}`).not.toMatch(bad);
  }
  expect(hosted["SKILL.md"]).toContain("share link");
  expect(hosted["references/data.md"]).toContain('{"inline": [rows]}');
});

test("local text keeps what hosted drops", () => {
  expect(skill).toContain("`look`");
  expect(skill).toContain("localhost:4317");
  expect(files["references/data.md"]).toContain("/abs/path/orders.csv");
});

test("forServer keeps one side and closes the gap it leaves", () => {
  const t = "a\n\n<!--local-->L\n<!--/local-->\n\nb <!--hosted-->H<!--/hosted-->";
  expect(forServer(t, false)).toBe("a\n\nL\n\n\nb ".replace("\n\n\n", "\n\n"));
  expect(forServer(t, true)).toBe("a\n\nb H");
});

test("maxRows cuts big inline datasets and says how many are left", () => {
  const cut = generateSkillFiles({ maxRows: 12 });
  expect(cut["examples/quakes.md"]).toContain("349 more rows like these");
  for (const [p, text] of Object.entries(cut)) expect(text.length, p).toBeLessThan(40_000);
});

test("recipes are on disk: an index of every axis/name, and one file each", async () => {
  const { recipes } = await import("../src/recipes/load.ts");
  const idx = files["recipes/index.md"];
  for (const r of recipes()) {
    expect(idx).toContain(`${r.axis}/${r.name}`);
    expect(files[`recipes/${r.axis}/${r.name}.md`], `${r.axis}/${r.name}`).toBeTruthy();
  }
  expect(files["recipes/motion/fluid.md"]).toBeTruthy();
  expect(skill).toContain("recipes/index.md");
  // local MCP-only clients have no recipes/ files: the line says when the index is there
  expect(skill).toContain("If the aurora skill folder is installed, `recipes/index.md` lists them.");
  expect(skill).not.toContain("open `recipes/index.md`");
  expect(generateSkillFiles({ hosted: true })["SKILL.md"]).not.toContain("recipes/index.md");
  expect(Object.keys(files).some((p) => /starter|skeleton|view\.json/.test(p))).toBe(false);
});

test("/api/skill's files are generated once per hosted flag", () => {
  const local = servedSkillFiles(false);
  expect(servedSkillFiles(false)).toBe(local);
  const hosted = servedSkillFiles(true);
  expect(servedSkillFiles(true)).toBe(hosted);
  expect(hosted).not.toBe(local);
  expect(local).toEqual(generateSkillFiles({ maxRows: 12 }));
  expect(hosted).toEqual(generateSkillFiles({ hosted: true, maxRows: 12 }));
  expect(Object.isFrozen(local)).toBe(true);
});
