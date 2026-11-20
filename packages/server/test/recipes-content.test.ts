import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { ViewSchema } from "@aurora/spec";
import { BUILTIN_DIR, loadRecipeDir, type Recipe } from "../src/recipes/load.ts";
import { forServer } from "../src/skill.ts";

const NAMES = {
  form: ["story", "explainer", "mechanism", "inspector", "ranking", "monitor", "what-if", "reference", "landing"],
  look: ["editorial-paper", "blueprint", "swiss-poster", "seismograph", "field-guide", "brutalist", "picture-book", "cinematic-dark", "sage-inspector"],
  motion: ["fluid", "scroll-scrub", "stepped", "draw-on", "continuous", "materialize"],
} as const;
const STARTERS = ["editorial-paper", "blueprint", "seismograph"];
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
      const want = r.axis === "look" && STARTERS.includes(r.name) ? [...HEADINGS, "Starter"]
        : r.axis === "form" && SKELETONS.includes(r.name) ? [...HEADINGS, "Skeleton"] : HEADINGS;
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
  it("only the three looks have starters, and only the five forms have skeletons", () => {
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
      expect(v.palette?.page).toBeTruthy();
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
