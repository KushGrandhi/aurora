import type { Axis, Recipe } from "./load.ts";
import { hasStarter } from "./start.ts";

export type Pick = { recipe: Recipe; score: number; why: string };
export const DEFAULTS: Record<Axis, string> = { form: "explainer", look: "fluid", motion: "fluid" };

const AXES: Axis[] = ["form", "look", "motion"];
const K1 = 1.2, B = 0.75;
const MAX_QUERY = 2000;
const MAX_LISTED = 40;
const STOP = new Set(
  "a an and the of to in on for with by is are be it i my me we our you your what which how about as at or from this that these those over do does would if into so up out see own use show page".split(" "),
);

/**
 * A fixed light suffix stemmer: ies, plural es/s, ing, ed, ly, then a final silent e (so save, saving, savings and
 * saved meet). Applied to the query and the documents alike.
 */
export function stem(w: string): string {
  if (w.length <= 3) return w;
  if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
  if (/(?:ss|x|z|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  for (const suf of ["ing", "ed", "ly"]) if (w.endsWith(suf) && w.length - suf.length >= 3) { w = w.slice(0, -suf.length); break; }
  if (w.length > 3 && w.endsWith("e") && !w.endsWith("ee")) w = w.slice(0, -1);
  return w;
}
/**
 * "landing" names the landing-page form only beside "page", "homepage" or "site": that pair is joined into one
 * token ("landingpage") in the query and the documents alike, and a bare "landing" (a moon landing) is not indexed.
 * "what if" (two stop words apart) is joined into "whatif" the same way.
 */
const LANDING_PAIR = /\blanding[\s-]+(?:pages?|homepages?|sites?|websites?)\b/g;
const WHAT_IF = /\bwhat[\s-]+if\b/g;
const JOINED: Record<string, string> = { [stem("landingpage")]: "landing page", whatif: "what if" };
const words = (s: string): string[] =>
  (s.toLowerCase().replace(LANDING_PAIR, "landingpage").replace(WHAT_IF, "whatif").match(/[a-z0-9]+/g) ?? [])
    .filter((w) => w !== "landing" && !STOP.has(w));
const tokens = (s: string): string[] => words(s).map(stem);
const docTokens = (r: Recipe): string[] => [
  ...tokens(r.name.replace(/-/g, " ")), ...tokens(r.title), ...tokens(r.when),
  ...r.tags.flatMap((t) => [...tokens(t), ...tokens(t)]),
];

function rankAxis(list: Recipe[], query: string[]): { recipe: Recipe; score: number; hits: string[] }[] {
  const docs = list.map(docTokens);
  const N = list.length || 1;
  const avg = docs.reduce((s, d) => s + d.length, 0) / N || 1;
  const df = new Map<string, number>();
  for (const d of docs) for (const w of new Set(d)) df.set(w, (df.get(w) ?? 0) + 1);
  return list.map((recipe, i) => {
    const tf = new Map<string, number>();
    for (const w of docs[i]) tf.set(w, (tf.get(w) ?? 0) + 1);
    let score = 0;
    const hits: string[] = [];
    for (const w of query) {
      const f = tf.get(w);
      if (!f) continue;
      const n = df.get(w)!;
      score += Math.log(1 + (N - n + 0.5) / (n + 0.5)) * (f * (K1 + 1)) / (f + K1 * (1 - B + B * docs[i].length / avg));
      hits.push(w);
    }
    return { recipe, score, hits };
  }).sort((a, b) => b.score - a.score || (a.recipe.name < b.recipe.name ? -1 : a.recipe.name > b.recipe.name ? 1 : 0));
}

/** Rank recipes against a need, per axis. An axis where nothing matches gets its default, marked as such. */
export function findRecipes(all: Recipe[], need: string, k = 3): Record<Axis, Pick[]> {
  const query = [...new Set(tokens((need ?? "").slice(0, MAX_QUERY)))];
  const out = {} as Record<Axis, Pick[]>;
  for (const axis of AXES) {
    const list = all.filter((r) => r.axis === axis);
    const ranked = rankAxis(list, query).filter((x) => x.score > 0).slice(0, Math.max(1, k));
    if (ranked.length) {
      out[axis] = ranked.map((x) => ({ recipe: x.recipe, score: x.score, why: `matched ${x.hits.map((h) => JOINED[h] ?? h).join(", ")}` }));
    } else {
      const d = list.find((r) => r.name === DEFAULTS[axis]) ?? list[0];
      out[axis] = d ? [{ recipe: d, score: 0, why: "a safe default; nothing matched" }] : [];
    }
  }
  return out;
}

const HEADINGS: Record<Axis, string> = { form: "Form", look: "Look", motion: "Motion" };
const id = (r: Recipe) => `${r.axis}/${r.name}`;

export function formatFind(need: string, picks: Record<Axis, Pick[]>, all: Recipe[]): string {
  const lines: string[] = [`Recipes for: ${need.trim().replace(/\s+/g, " ").slice(0, 200) || "(no requirement given)"}`, ""];
  const matched: Recipe[] = [];
  for (const axis of AXES) {
    lines.push(`## ${HEADINGS[axis]}`);
    const ps = picks[axis] ?? [];
    const none = ps.every((p) => p.score === 0);
    if (none) lines.push(`This axis: nothing matched; pick from the list.${ps[0] ? ` If unsure, \`${id(ps[0].recipe)}\` is a safe default.` : ""}`);
    else for (const p of ps) { lines.push(`- \`${id(p.recipe)}\` — ${p.recipe.title}: ${p.why}`); matched.push(p.recipe); }
    const shown = new Set(none ? [] : ps.map((p) => id(p.recipe)));
    const rest = all.filter((r) => r.axis === axis && !shown.has(id(r)))
      .map((r) => `\`${id(r)}\`${r.tags.length ? ` (${r.tags.slice(0, 2).map((t) => t.slice(0, 16)).join(", ")})` : ""}`);
    const more = rest.length > MAX_LISTED ? `, +${rest.length - MAX_LISTED} more (aurora_guide({"recipe": "${axis}/<name>"}) opens any)` : "";
    lines.push(`Also on this axis: ${rest.slice(0, MAX_LISTED).join(", ") || "(none)"}${more}`, "");
  }
  const ids = new Set(matched.map(id));
  const combos = new Set<string>();
  for (const r of matched) for (const p of r.pairs) if (ids.has(p) && p !== id(r)) combos.add([id(r), p].sort().join(" + "));
  if (combos.size) lines.push(`Combines well: ${[...combos].map((c) => c.split(" + ").map((x) => `\`${x}\``).join(" + ")).join("; ")}`, "");
  lines.push('These are options. Open one with aurora_guide({"recipe": "axis/name"}), or build your own way if you have a better idea.');
  return lines.join("\n");
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** The loop step a page made by `start` carries on from (render is done; add with patch). The guide says the same; a test ties them. */
export const LOOP_STEP_AFTER_START = 4;

/**
 * The compact top block of aurora_guide({need}): the best pick per axis (an unmatched axis shows its default and says
 * so), then the next call. `start` names a matched look when it has a starter and the form has a skeleton. An unmatched
 * look asks the model to choose one from the subject first, and offers only the default look (Fluid, calm enough to
 * suit anything) as the safe fallback, never another concrete look. No "Also on this axis" lists; under 1,500 characters.
 */
export function formatPicks(need: string, picks: Record<Axis, Pick[]>, all: Recipe[]): string {
  const clean = clip(need.trim().replace(/\s+/g, " "), 120);
  const none = AXES.every((a) => (picks[a]?.[0]?.score ?? 0) === 0);
  const lines = [`${none ? "Nothing matched; these are placeholders. " : ""}Recipes for: ${clean || "(no requirement given)"}`];
  for (const axis of AXES) {
    const p = picks[axis]?.[0];
    if (p) lines.push(`- \`${id(p.recipe)}\` — ${clip(p.recipe.title, 60)}: ${clip(p.why, 120)}`);
  }
  const look = picks.look?.[0];
  const form = picks.form?.[0];
  const skeleton = !!form && all.some((r) => r.axis === "form" && r.name === form.recipe.name && r.files["Body.tsx"]);
  const after = `Then change its words and data in content.ts with patch (editFile), and carry on from step ${LOOP_STEP_AFTER_START} of the loop below.`;
  const startOf = (lk: string, fm: string) => `start({"look": "${lk}", "form": "${fm}", "viewId": "<id>", "title": "<title>"})`;
  lines.push("");
  if (look && look.score > 0) {
    if (skeleton && hasStarter(look.recipe)) lines.push(`Next: ${startOf(look.recipe.name, form!.recipe.name)} renders a working page in this look and form. ${after}`);
    else lines.push(`Next: aurora_guide({"recipe": "${id(look.recipe)}"}) explains this look; build the page in it with render, following the loop below.`);
  } else {
    const find = `aurora_guide({"find": "${clip(clean.replace(/["\\]/g, ""), 60) || "<what you are making>"}"})`;
    lines.push(`No look matched this subject: choose one from the subject (references/design-language.md), or see every look with ${find}.`);
    const choose = !!form && form.score > 0 && skeleton;
    if (choose)
      lines.push(`With a look that has a starter (${all.filter(hasStarter).map((r) => r.name).join(", ")}): ${startOf("<a look you choose>", form!.recipe.name)} renders a working page in this form. ${after}`);
    const fallback = all.find((r) => r.axis === "look" && r.name === DEFAULTS.look);
    // the "Then change its words…" step is said once: on the choose line when there is one, else here
    if (fallback && skeleton && hasStarter(fallback))
      lines.push(`If unsure, ${fallback.title} is the safe default: ${startOf(fallback.name, form!.recipe.name)} renders a working page in it.${choose ? "" : ` ${after}`}`);
    else if (fallback) lines.push(`If unsure, ${fallback.title} is the safe default: aurora_guide({"recipe": "${id(fallback)}"}) explains it.`);
  }
  lines.push("These are suggestions, not rules: if the task needs something they don't fit, build your own (the guide below explains how).");
  return lines.join("\n");
}
