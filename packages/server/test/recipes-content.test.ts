import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { ViewSchema } from "@aurora/spec";
import { BUILTIN_DIR, loadRecipeDir, type Recipe } from "../src/recipes/load.ts";
import { forServer } from "../src/skill.ts";

const NAMES = {
  form: ["story", "explainer", "mechanism", "inspector", "ranking", "monitor", "what-if", "reference", "landing"],
  look: ["editorial-paper", "blueprint", "swiss-poster", "seismograph", "field-guide", "brutalist", "picture-book", "cinematic-dark", "sage-inspector", "fluid", "paper-cutout", "neon-lowpoly", "silent-film"],
  motion: ["fluid", "scroll-scrub", "stepped", "draw-on", "continuous", "materialize"],
} as const;
// The element looks (Plan B): recipes that are exact compositions of kit parts, each with a starter.
// OWN is each look's own elements (look-specific parts only: shared ones like Surface, Press, Grain and useStepped
// don't count); its starter must use at least three of them.
const OWN: Record<string, string[]> = {
  fluid: ["Display", "Segmented", "Toggle", "Sheet", "Counter", "Card", "Pane", "Draggable", "Materialize"],
  "paper-cutout": ["Cutout", "PaperStack", "Pin", "edgePath"],
  "neon-lowpoly": ["Neon", "Toon", "LowPoly", "NeonGrid", "Bloom", "SynthSun", "NeonText"],
  "silent-film": ["Film", "TitleCard", "Iris"],
};
const ELEMENT_LOOKS = Object.keys(OWN);
const STARTERS = ["editorial-paper", "blueprint", "seismograph", ...ELEMENT_LOOKS];
const SKELETONS = ["story", "explainer", "what-if", "monitor", "landing"];
const HEADINGS = ["When it fits", "How it works", "Never", "Make it yours", "Example"];
const LICENCE = 'Adapted from emilkowalski/skills (apple-design), MIT licence, and Apple\'s WWDC 2018 talk "Designing Fluid Interfaces".';
// The hosted forbid list, as in skill.test.ts.
const FORBID = [/`(look|profile|variants|events|compose)`/, /localhost/, /\.ndjson/, /\/abs\//, /\.aurora\/views/, /absolute (local )?path/];

const warnings: string[] = [];
const all: Recipe[] = loadRecipeDir(BUILTIN_DIR, "builtin", (m) => warnings.push(m));
const get = (axis: string, name: string) => all.find((r) => r.axis === axis && r.name === name)!;
const ids = new Set(all.map((r) => `${r.axis}/${r.name}`));

/** Export names of the sandbox kit, read as text: the server never imports renderer code. */
function kitExports(): Set<string> {
  const src = readFileSync(fileURLToPath(new URL("../../renderer/sandbox/kit/index.ts", import.meta.url)), "utf8");
  const names = new Set<string>();
  for (const m of src.matchAll(/export\s*\{([^}]*)\}/g))
    for (const part of m[1].split(",")) {
      const n = part.trim();
      if (n && !n.startsWith("type ")) names.add(n.split(/\s+as\s+/).pop()!.trim());
    }
  return names;
}

describe("built-in recipes", () => {
  it("every recipe folder parses, with no warnings", () => {
    const folders = (["form", "look", "motion"] as const).flatMap((a) =>
      existsSync(join(BUILTIN_DIR, a)) ? readdirSync(join(BUILTIN_DIR, a)).map((n) => `${a}/${n}`) : []);
    expect(warnings).toEqual([]);
    expect([...ids].sort()).toEqual(folders.sort());
  });

  it("each axis has exactly the listed names", () => {
    for (const axis of ["form", "look", "motion"] as const)
      expect(all.filter((r) => r.axis === axis).map((r) => r.name).sort()).toEqual([...NAMES[axis]].sort());
  });

  it("every body opens with its title and has the required headings, in order", () => {
    for (const r of all) {
      expect(r.body.trimStart().startsWith(`# ${r.title}\n`), `${r.axis}/${r.name} title`).toBe(true);
      const h2 = [...r.body.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
      // every look and motion is a composition: Compose comes after How it works
      const want = r.axis === "form" ? (SKELETONS.includes(r.name) ? [...HEADINGS, "Skeleton"] : HEADINGS)
        : [HEADINGS[0], HEADINGS[1], "Compose", ...HEADINGS.slice(2), ...(r.axis === "look" && STARTERS.includes(r.name) ? ["Starter"] : [])];
      expect(h2, `${r.axis}/${r.name} headings`).toEqual(want);
    }
  });

  it("every pairs/avoid entry names an existing recipe", () => {
    for (const r of all) for (const ref of [...r.pairs, ...r.avoid]) expect(ids.has(ref), `${r.axis}/${r.name} -> ${ref}`).toBe(true);
  });

  it("every kit entry is exported by the sandbox kit", () => {
    const kit = kitExports();
    expect(kit.has("Draggable")).toBe(true);
    for (const r of all) for (const k of r.kit) expect(kit.has(k), `${r.axis}/${r.name} kit ${k}`).toBe(true);
  });

  it("hosted text passes the forbid list and no markers survive", () => {
    for (const r of all) {
      const hosted = forServer(r.body, true);
      for (const bad of FORBID) expect(hosted, `${r.axis}/${r.name} matches ${bad}`).not.toMatch(bad);
      for (const h of [false, true]) expect(forServer(r.body, h)).not.toMatch(/<!--\/?(local|hosted)-->/);
    }
  });

  it("every body is under 12,000 characters", () => {
    for (const r of all) expect(r.body.length, `${r.axis}/${r.name}`).toBeLessThan(12000);
  });

  it("every Make it yours section says what to change, and nothing says a recipe must be used", () => {
    for (const r of all) {
      const yours = r.body.split("## Make it yours")[1]?.split("## Example")[0] ?? "";
      expect(yours.trim().length, `${r.axis}/${r.name}`).toBeGreaterThan(80);
      expect(r.body, `${r.axis}/${r.name}`).not.toMatch(/must use (this|a) recipe|always use this/i);
    }
  });

  it("the monitor skeleton marks the exception in bad, not the accent", () => {
    const b = get("form", "monitor").files["Body.tsx"];
    expect(b).toContain('alert ? "text-bad" : "text-good"');
  });

  it("motion/fluid holds the playbook values and the licence line", () => {
    const b = get("motion", "fluid").body;
    for (const s of ["bounce: 0.2", "0.998", "0.55", LICENCE]) expect(b).toContain(s);
    expect(b.trimEnd().endsWith(LICENCE)).toBe(true);
  });
});

describe("starters and skeletons", () => {
  it("only the listed looks have starters, and only the five forms have skeletons", () => {
    expect(all.filter((r) => r.axis === "look" && Object.keys(r.files).length).map((r) => r.name).sort()).toEqual([...STARTERS].sort());
    expect(all.filter((r) => r.axis === "form" && Object.keys(r.files).length).map((r) => r.name).sort()).toEqual([...SKELETONS].sort());
  });

  it("every starter has a view.json with the placeholders and an App.tsx importing ./Body", () => {
    for (const n of STARTERS) {
      const f = get("look", n).files;
      const raw = f["view.json"];
      for (const p of ["__ID__", "__TITLE__", "__SUMMARY__", "__FILE__", "__BODY__", "__CONTENT__"]) expect(raw, `${n} ${p}`).toContain(p);
      const v = JSON.parse(raw);
      expect(v.id).toBe("__ID__");
      // Fluid follows the person's light or dark choice (no page); every other starter sets its own stage
      if (n === "fluid") expect(v.palette?.page).toBeUndefined();
      else expect(v.palette?.page).toBeTruthy();
      expect(v.fonts?.display).toBeTruthy();
      expect(v.sections).toHaveLength(1);
      expect(v.sections[0].items).toHaveLength(1);
      expect(v.sections[0].items[0].c).toMatchObject({ type: "design", display: "page", files: { "App.tsx": "__FILE__", "Body.tsx": "__BODY__", "content.ts": "__CONTENT__" } });
      expect(f["App.tsx"]).toMatch(/import Body from "\.\/Body(\.tsx)?"/);
      expect(f["App.tsx"]).toContain("<Body />");
      expect(f["App.tsx"] + f["view.json"]).not.toMatch(/https?:\/\//);
      expect(f["App.tsx"], n).not.toMatch(/\btext-white\b/);
    }
  });

  it("every starter, filled with any skeleton, is a valid view", () => {
    for (const n of STARTERS)
      for (const s of SKELETONS) {
        const look = get("look", n);
        const v = JSON.parse(look.files["view.json"]);
        Object.assign(v, { id: "x", title: "T", summary: "S" });
        v.sections[0].items[0].c.files = { "App.tsx": look.files["App.tsx"], "Body.tsx": get("form", s).files["Body.tsx"], "content.ts": get("form", s).files["content.ts"] };
        expect(ViewSchema.safeParse(v).success, `${n} + ${s}`).toBe(true);
      }
  });

  it("every anchor in a look's Starter section occurs exactly once in its files with any skeleton", () => {
    for (const n of STARTERS) {
      const look = get("look", n);
      const section = look.body.split("## Starter")[1];
      const anchors = [...section.matchAll(/^- `([^`]+)` anchor `([^`]+)`/gm)].map((m) => ({ file: m[1], find: m[2] }));
      expect(anchors.length, n).toBeGreaterThanOrEqual(2);
      for (const s of SKELETONS) {
        const files: Record<string, string> = { "App.tsx": look.files["App.tsx"], "Body.tsx": get("form", s).files["Body.tsx"] };
        for (const a of anchors) {
          expect(files[a.file], `${n}+${s}: ${a.file}`).toBeDefined();
          expect(files[a.file].split(a.find).length - 1, `${n}+${s}: ${a.find}`).toBe(1);
          const other = Object.entries(files).filter(([k]) => k !== a.file).map(([, t]) => t).join("\n");
          expect(other.includes(a.find), `${n}+${s}: ${a.find} also elsewhere`).toBe(false);
        }
      }
    }
  });

  it("every skeleton Body.tsx has a default export, uses tokens only and no network", () => {
    for (const n of SKELETONS) {
      const b = get("form", n).files["Body.tsx"];
      expect(b, n).toContain("export default");
      expect(b, n).not.toMatch(/#[0-9a-fA-F]{3,8}\b|https?:\/\/|\b(slate|gray|zinc|neutral|stone|blue|red|green)-\d{2,3}\b|\bdark:/);
      expect(b, n).not.toMatch(/\bfetch\(|Math\.random\(/);
      // text on a filled accent must hold contrast in every look (some accents are light): text-page, never text-white
      expect(b, n).not.toMatch(/\btext-white\b/);
      const imports = [...b.matchAll(/from "([^"]+)"/g)].map((m) => m[1]);
      for (const i of imports) expect(["react", "aurora/kit", "motion/react", "lucide-react", "./content"], `${n} imports ${i}`).toContain(i);
      // the layout lives in Body.tsx, every word and number in content.ts
      expect(b, n).toContain('import { CONTENT } from "./content";');
      expect(b, n).not.toMatch(/const CONTENT\b/);
      const c = get("form", n).files["content.ts"];
      expect(c, n).toMatch(/^export const CONTENT = \{$/m);
      expect(c, n).not.toMatch(/^import /m);
      // the recipe's Skeleton section gives CONTENT's shape: every top-level key, and no sample values
      const sk = get("form", n).body.split("## Skeleton")[1] ?? "";
      const keys = [...c.matchAll(/^  (\w+):/gm)].map((m) => m[1]);
      expect(keys.length, n).toBeGreaterThan(2);
      for (const k of keys) expect(sk, `${n} ${k}`).toMatch(new RegExp(`^  ${k}:`, "m"));
      expect(sk, n).toContain('{"path": "content.ts"');
      expect(sk, n).toContain("keep `Body.tsx` unless you want a different layout");
    }
  });
});

/** A recipe's `## <heading>` section, up to the next `## `. */
const sectionOf = (body: string, h: string) => (body.split(new RegExp(`^## ${h}\\s*$`, "m"))[1] ?? "").split(/^## /m)[0];
const kitImports = (code: string) => [...code.matchAll(/import\s*\{([^}]*)\}\s*from\s*"aurora\/kit"/g)]
  .flatMap((m) => m[1].split(",").map((x) => x.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0].trim()).filter(Boolean));

// The modules a Compose shell may import from: the design canvas's bundled libraries and the page's own files.
const SHELL_IMPORTS = ["react", "aurora/kit", "./Body", "./model", "./geometry", "three", "@react-three/fiber", "@react-three/drei", "motion/react", "gsap"];
const COMPOSED = all.filter((r) => r.axis === "look" || r.axis === "motion");
const composeCode = (r: Recipe) => /```tsx\n([\s\S]*?)```/.exec(sectionOf(r.body, "Compose"))?.[1] ?? "";

/** Words in each prose paragraph of a body (code blocks, tables and headings skipped; each list item counted alone). */
function paragraphs(body: string): { words: number; text: string }[] {
  const prose = body.replace(/```[\s\S]*?```/g, "");
  const out: { words: number; text: string }[] = [];
  for (const block of prose.split(/\n\s*\n/)) {
    const lines = block.split("\n").filter((l) => l.trim() && !/^\s*(\||#)/.test(l));
    const items: string[] = [];
    for (const l of lines) if (/^\s*(- |\d+\. )/.test(l) || !items.length) items.push(l); else items[items.length - 1] += " " + l;
    for (const t of items) out.push({ words: t.trim().split(/\s+/).filter(Boolean).length, text: t.trim().slice(0, 60) });
  }
  return out;
}

describe("looks and motions: recipes composed of kit parts", () => {
  const kit = kitExports();

  for (const r of COMPOSED) {
    const id = `${r.axis}/${r.name}`;
    it(`${id}: Compose has a trait table naming kit parts and a shell importing only real kit exports`, () => {
      const compose = sectionOf(r.body, "Compose");
      expect(compose, id).toMatch(/^\| *Trait *\| *Kit part *\| *Props/m);
      const rows = compose.split("\n").filter((l) => /^\|/.test(l) && !/^\| *-/.test(l)).slice(1);
      expect(rows.length, id).toBeGreaterThanOrEqual(r.axis === "look" ? 5 : 4);
      // every row names a kit part in backticks that aurora/kit exports
      for (const row of rows) {
        const part = row.split("|")[2] ?? "";
        const names = [...part.matchAll(/`([A-Za-z]+)/g)].map((m) => m[1]);
        expect(names.length, `${id}: ${row}`).toBeGreaterThan(0);
        for (const k of names) expect(kit.has(k), `${id}: ${k} in "${row}"`).toBe(true);
      }
      const code = composeCode(r);
      const lines = code.trimEnd().split("\n").length;
      expect(lines, id).toBeGreaterThanOrEqual(r.axis === "look" ? 30 : 15);
      expect(lines, id).toBeLessThanOrEqual(60);
      const used = kitImports(code);
      expect(used.length, id).toBeGreaterThan(0);
      for (const k of used) expect(kit.has(k), `${id} imports ${k}`).toBe(true);
      for (const i of [...code.matchAll(/from "([^"]+)"/g)].map((m) => m[1])) expect(SHELL_IMPORTS, `${id} imports ${i}`).toContain(i);
      // tokens only: no Tailwind colour scales, no dark: variant, no network, no unseeded randomness
      expect(code, id).not.toMatch(/\b(slate|gray|zinc|neutral|stone|blue|red|green)-\d{2,3}\b|\bdark:|https?:\/\/|Math\.random\(/);
      // the front matter's kit list names what the shell imports
      for (const k of used) expect(r.kit, `${id} kit list lacks ${k}`).toContain(k);
    });

    it(`${id}: Never lists at least five concrete failures`, () => {
      expect(sectionOf(r.body, "Never").split("\n").filter((l) => /^- /.test(l)).length, id).toBeGreaterThanOrEqual(5);
    });

    it(`${id}: no prose paragraph runs over 80 words`, () => {
      for (const p of paragraphs(r.body)) expect(p.words, `${id}: "${p.text}…"`).toBeLessThanOrEqual(80);
    });
  }

  for (const r of COMPOSED.filter((x) => x.axis === "motion"))
    it(`motion/${r.name}: Compose says what happens under reduced motion`, () => {
      expect(sectionOf(r.body, "Compose"), r.name).toMatch(/reduced motion/i);
    });

  for (const n of STARTERS)
    it(`${n}: the starter's App.tsx is the Compose shell, byte for byte`, () => {
      const look = get("look", n);
      expect(look.files["App.tsx"].trim(), n).toBe(composeCode(look).trim());
    });
});

describe("element looks: their own elements", () => {
  it("DEFAULTS.look is fluid", async () => {
    const { DEFAULTS } = await import("../src/recipes/find.ts");
    expect(DEFAULTS.look).toBe("fluid");
  });

  for (const n of ELEMENT_LOOKS)
    it(`${n}: the starter uses at least 3 of the look's own elements`, () => {
      const used = kitImports(get("look", n).files["App.tsx"]);
      const own = used.filter((k) => OWN[n].includes(k));
      expect(own.length, `${n} uses ${own.join(", ")}`).toBeGreaterThanOrEqual(3);
    });
});
