import { describe, expect, test } from "vitest";
import { DEFAULTS, findRecipes, formatFind } from "../src/recipes/find.ts";
import type { Axis } from "../src/recipes/load.ts";
import { FIXTURES as all } from "./fixtures/recipe-fixtures.ts";
import { recipes } from "../src/recipes/load.ts";

const TABLE: [string, Axis, string][] = [
  ["explain how a V8 engine works", "form", "mechanism"],
  ["kids explainer about the moon landing, playful", "look", "picture-book"],
  ["rank laptops by what I care about", "form", "ranking"],
  ["earthquakes over the last year on a map", "look", "seismograph"],
  ["a landing page for a notes app", "form", "landing"],
  ["technical drawing of how a bridge is built", "look", "blueprint"],
  ["a dashboard I open every morning to see what is wrong", "form", "monitor"],
  ["how much water do I use, with my own numbers", "form", "what-if"],
  ["a data story about bike trips", "form", "story"],
  ["scroll through a solar eclipse", "motion", "scroll-scrub"],
];

const HELDOUT: [string, Axis, string][] = [
  ["how does a jet turbine work", "form", "mechanism"],
  ["show my kid how volcanoes erupt", "look", "picture-book"],
  ["which electric car should I buy", "form", "ranking"],
  ["seismic activity near tokyo this week", "look", "seismograph"],
  ["homepage for my startup", "form", "landing"],
  ["schematic of a suspension bridge", "look", "blueprint"],
  ["keep an eye on our server errors", "form", "monitor"],
  ["what would my mortgage cost if rates go up", "form", "what-if"],
  ["tell the story of rising rents in berlin", "form", "story"],
  ["animate the phases of the moon as I scroll", "motion", "scroll-scrub"],
  ["browse every pokemon by type", "form", "reference"],
  ["birds of north america", "look", "field-guide"],
  ["launch film for a new phone", "look", "cinematic-dark"],
  ["slice sales by region and month", "form", "inspector"],
  ["map of a hiking route drawing itself", "motion", "draw-on"],
];

const top = (need: string, axis: Axis) => findRecipes(all, need)[axis].filter((p) => p.score > 0).map((p) => p.recipe.name);

describe("findRecipes", () => {
  test.each(TABLE)("%s -> %s/%s", (need, axis, name) => {
    expect(top(need, axis)).toContain(name);
  });

  test("held-out needs: at least 9 of 15 in the top 3; all named in the formatted output", () => {
    const hits = HELDOUT.filter(([n, a, e]) => top(n, a).includes(e)).length;
    expect(hits).toBeGreaterThanOrEqual(9);
    for (const [n, a, e] of HELDOUT) {
      const picks = findRecipes(all, n);
      expect(formatFind(n, picks, all)).toContain(`${a}/${e}`);
    }
  });

  test.each(["", "qwzx", "bachon ke liye chand"])("no match %j returns the defaults", (need) => {
    const r = findRecipes(all, need);
    for (const axis of ["form", "look", "motion"] as Axis[]) {
      expect(r[axis]).toHaveLength(1);
      expect(r[axis][0].recipe.name).toBe(DEFAULTS[axis]);
      expect(r[axis][0].why).toBe("a safe default; nothing matched");
    }
  });

  test("k limits picks per axis", () => {
    expect(findRecipes(all, "scroll the sequence", 2).motion.length).toBeLessThanOrEqual(2);
  });

  test("deterministic", () => {
    const need = "kids explainer about the moon landing, playful";
    expect(JSON.stringify(findRecipes(all, need))).toBe(JSON.stringify(findRecipes(all, need)));
  });

  test("tolerates a huge or odd query", () => {
    expect(() => findRecipes(all, "x".repeat(50_000))).not.toThrow();
    expect(() => findRecipes(all, "💥 ... ---")).not.toThrow();
  });
});

describe("formatFind", () => {
  const CLOSING = 'These are options. Open one with aurora_guide({"recipe": "axis/name"}), or build your own way if you have a better idea.';

  test("closing line, size bound, axis index", () => {
    const need = "kids explainer about the moon landing, playful";
    const out = formatFind(need, findRecipes(all, need), all);
    expect(out).toContain(CLOSING);
    expect(out.length).toBeLessThan(6000);
    for (const h of ["## Form", "## Look", "## Motion"]) expect(out).toContain(h);
    expect(out.match(/Also on this axis:/g)).toHaveLength(3);
    expect(out).toMatch(/`look\/picture-book` — Picture book: .*kid/);
    // every recipe is either a pick or in the index
    for (const r of all) expect(out).toContain(`${r.axis}/${r.name}`);
  });

  test("an all-zero axis says nothing matched and still lists everything", () => {
    const out = formatFind("qwzx", findRecipes(all, "qwzx"), all);
    expect(out).toContain("nothing matched; pick from the list");
    expect(out).toContain("explainer");
    for (const r of all) expect(out).toContain(`${r.axis}/${r.name}`);
    expect(out).toContain(CLOSING);
  });

  test("combines well uses pairs among picks", () => {
    const need = "a data story about bike trips, scroll through it";
    const picks = findRecipes(all, need);
    const names = [...picks.form, ...picks.motion].map((p) => `${p.recipe.axis}/${p.recipe.name}`);
    const out = formatFind(need, picks, all);
    if (names.includes("form/story") && names.includes("motion/scroll-scrub")) expect(out).toContain("Combines well");
  });

  test("stays under 10,000 characters at 100 recipes", () => {
    const big = [...all];
    for (let i = 0; big.length < 100; i++) big.push({ ...all[i % all.length], name: `${all[i % all.length].name}-${i}` });
    const need = "scroll through a solar eclipse";
    expect(formatFind(need, findRecipes(big, need), big).length).toBeLessThan(10_000);
  });

  test("capped and under 10,000 characters at 300 recipes with long tags", () => {
    const big = [...all];
    for (let i = 0; big.length < 300; i++) {
      const b = all[i % all.length];
      big.push({ ...b, name: `${b.name}-${i}`, tags: Array.from({ length: 8 }, (_, j) => `${"longtagword".repeat(4)}${j}`) });
    }
    const need = "scroll through a solar eclipse";
    const out = formatFind(need, findRecipes(big, need), big);
    expect(out.length).toBeLessThan(10_000);
    expect(out).toMatch(/\+\d+ more/);
  });
});

describe("findRecipes on the real built-in recipes", () => {
  const real = recipes();
  const pick = (need: string, axis: Axis) => findRecipes(real, need)[axis].filter((p) => p.score > 0).map((p) => p.recipe.name);

  test.each(TABLE)("%s -> %s/%s", (need, axis, name) => {
    expect(pick(need, axis)).toContain(name);
  });

  test("a moon landing is not a landing page: explainer in the top 2, landing not first", () => {
    const got = findRecipes(real, "explain the moon landing to kids, playful").form.map((p) => p.recipe.name);
    expect(got.slice(0, 2)).toContain("explainer");
    expect(got[0]).not.toBe("landing");
    for (const need of ["a landing page for a notes app", "landing-page for my band", "a landing site for a launch"])
      expect(pick(need, "form")[0], need).toBe("landing");
  });

  test("held-out needs: at least 9 of 15 in the top 3", () => {
    const misses = HELDOUT.filter(([n, a, e]) => !pick(n, a).includes(e)).map(([n, a, e]) => `${n} -> ${a}/${e} got ${pick(n, a).join(", ")}`);
    expect(HELDOUT.length - misses.length, misses.join("\n")).toBeGreaterThanOrEqual(9);
  });
});
