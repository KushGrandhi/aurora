import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export type Axis = "form" | "look" | "motion";
export type Recipe = {
  axis: Axis; name: string;
  title: string; when: string;
  tags: string[]; pairs: string[]; avoid: string[]; kit: string[];
  body: string;
  files: Record<string, string>;
  source: "builtin" | "pack";
};

const AXES: Axis[] = ["form", "look", "motion"];
const NAME_RE = /^[a-z][a-z0-9-]*$/;
const LIST_KEYS = ["tags", "pairs", "avoid", "kit"];
const KNOWN = ["title", "when", ...LIST_KEYS];
const HINT = "one line per key; lists are comma-separated";
/** The folder a recipe's files live in, by axis. */
const FILES_DIR: Partial<Record<Axis, string>> = { look: "starter", form: "skeleton" };
const REQUIRED_FILES: Partial<Record<Axis, string[]>> = { look: ["App.tsx", "view.json"], form: ["Body.tsx"] };

export const BUILTIN_DIR: string = fileURLToPath(new URL("./", import.meta.url));

function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function nearest(key: string): string {
  return KNOWN.reduce((best, k) => (distance(key, k) < distance(key, best) ? k : best), KNOWN[0]);
}

function unquote(v: string): string {
  const m = /^(["'])(.*)\1$/.exec(v);
  return m ? m[2] : v;
}
function parseList(v: string): string[] {
  let s = v.trim();
  if (s.startsWith("[") && s.endsWith("]")) s = s.slice(1, -1);
  return s.split(",").map((x) => unquote(x.trim())).filter(Boolean);
}

/** Parse a recipe file. Returns the recipe, or a string saying why it is invalid. `warn` gets non-fatal problems. */
export function parseRecipe(text: string, axis: Axis, name: string, warn: (m: string) => void = () => {}): Recipe | string {
  const src = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const m = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n([\s\S]*))?$/.exec(src);
  if (!m) return "no front matter (expected a leading --- block)";
  const body = m[2] ?? "";
  const values: Record<string, string> = Object.create(null);
  for (const line of m[1].split("\n")) {
    if (line.trim() === "" || line.trimStart().startsWith("#")) continue;
    if (/^\s/.test(line)) return `indented or continuation line "${line.trim()}": ${HINT}`;
    if (line.startsWith("- ")) return `list item line "${line}": ${HINT}`;
    const i = line.indexOf(":");
    if (i < 0) return `line "${line}" has no colon: ${HINT}`;
    const key = line.slice(0, i).trim();
    const value = line.slice(i + 1).trim();
    if (value === ">" || value === "|") return `"${key}" uses a ${value} block value: ${HINT}`;
    if (key in values) return `duplicate key "${key}"`;
    values[key] = value;
    if (!KNOWN.includes(key)) warn(`aurora: recipe ${axis}/${name}: unknown key "${key}" (did you mean "${nearest(key)}"?)`);
  }
  const title = unquote(values.title ?? "");
  const when = unquote(values.when ?? "");
  if (!when) return 'missing required "when"';
  if (!title) return 'missing required "title"';
  return {
    axis, name, title, when,
    tags: parseList(values.tags ?? ""), pairs: parseList(values.pairs ?? ""),
    avoid: parseList(values.avoid ?? ""), kit: parseList(values.kit ?? ""),
    body, files: {}, source: "builtin",
  };
}

function readFiles(dir: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const f of readdirSync(dir).sort()) {
    const p = join(dir, f);
    if (statSync(p).isFile()) files[f] = readFileSync(p, "utf8");
  }
  return files;
}

/**
 * Load every recipe under `dir/<axis>/<name>/recipe.md`. An invalid recipe is skipped with one
 * `aurora: recipe <path> skipped: <reason>` warning.
 */
export function loadRecipeDir(dir: string, source: Recipe["source"], warn: (m: string) => void): Recipe[] {
  const out: Recipe[] = [];
  for (const axis of AXES) {
    const axisDir = join(dir, axis);
    if (!existsSync(axisDir)) continue;
    let names: string[];
    try { names = readdirSync(axisDir).sort(); } catch (e) { warn(`aurora: recipe ${axisDir} skipped: ${(e as Error).message}`); continue; }
    for (const name of names) {
      const rdir = join(axisDir, name);
      const skip = (why: string) => warn(`aurora: recipe ${rdir} skipped: ${why}`);
      try { if (!statSync(rdir).isDirectory()) continue; } catch (e) { skip((e as Error).message); continue; }
      if (!NAME_RE.test(name)) { skip(`folder name must match ${NAME_RE}`); continue; }
      let text: string;
      try { text = readFileSync(join(rdir, "recipe.md"), "utf8"); } catch { skip("no recipe.md"); continue; }
      const r = parseRecipe(text, axis, name, warn);
      if (typeof r === "string") { skip(r); continue; }
      r.source = source;
      const sub = FILES_DIR[axis];
      try { if (sub && existsSync(join(rdir, sub))) r.files = readFiles(join(rdir, sub)); } catch (e) { skip((e as Error).message); continue; }
      const missing = sub && existsSync(join(rdir, sub)) ? (REQUIRED_FILES[axis] ?? []).filter((f) => !(f in r.files)) : [];
      if (missing.length) { skip(`${sub}/ must contain ${missing.join(", ")}`); continue; }
      out.push(r);
    }
  }
  return out;
}

/** Built-ins, then the operator pack's recipes (a pack recipe replaces a built-in of the same axis/name). */
export function loadRecipes(opts: { packDir?: string; warn?: (m: string) => void } = {}): Recipe[] {
  const warn = opts.warn ?? ((m: string) => console.warn(m));
  const all = new Map<string, Recipe>();
  for (const r of loadRecipeDir(BUILTIN_DIR, "builtin", warn)) all.set(`${r.axis}/${r.name}`, r);
  if (opts.packDir) {
    let isDir: boolean | undefined;
    try { isDir = statSync(opts.packDir).isDirectory(); } catch { isDir = undefined; }
    if (isDir === undefined) warn(`aurora: recipe ${opts.packDir} skipped: pack folder (AURORA_RECIPES_DIR) not found`);
    else if (!isDir) warn(`aurora: recipe ${opts.packDir} skipped: pack folder (AURORA_RECIPES_DIR) is not a directory`);
    else
      for (const r of loadRecipeDir(opts.packDir, "pack", warn)) {
        const id = `${r.axis}/${r.name}`;
        if (all.get(id)?.source === "builtin") warn(`aurora: recipe ${id} replaces built-in`);
        all.set(id, r);
      }
  }
  const list = [...all.values()];
  for (const r of list)
    for (const key of ["pairs", "avoid"] as const)
      for (const ref of r[key])
        if (!all.has(ref)) warn(`aurora: recipe ${r.axis}/${r.name}: ${key} "${ref}" names no loaded recipe`);
  return list;
}

let cached: Recipe[] | undefined;
export function recipes(): Recipe[] {
  return (cached ??= loadRecipes({ packDir: process.env.AURORA_RECIPES_DIR }));
}
