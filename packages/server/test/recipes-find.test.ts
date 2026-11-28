import { describe, expect, test } from "vitest";
import { DEFAULTS, findRecipes, formatFind, formatPicks, LOOP_STEP_AFTER_START, stem } from "../src/recipes/find.ts";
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

describe("formatPicks (the compact top block for aurora_guide({need}))", () => {
  const real = recipes();
  test("one pick per axis, no axis lists, a start call when the look has a starter and the form a skeleton", () => {
    const need = "technical drawing of how a bridge is built, explained step by step";
    const picks = findRecipes(real, need, 1);
    const out = formatPicks(need, picks, real);
    for (const axis of ["form", "look", "motion"] as const) expect(out).toContain(`\`${axis}/${picks[axis][0].recipe.name}\` — ${picks[axis][0].recipe.title}: `);
    expect(out).not.toContain("Also on this axis");
    expect(picks.look[0].recipe.name).toBe("blueprint");
    expect(out).toContain(`start({"look": "blueprint", "form": "${picks.form[0].recipe.name}", "viewId": "<id>", "title": "<title>"})`);
    expect(out.length).toBeLessThan(1500);
  });
  test("a look without a starter gets the recipe call for that look", () => {
    const need = "kids explainer about the moon landing, playful";
    const picks = findRecipes(real, need, 1);
    expect(picks.look[0].recipe.name).toBe("picture-book");
    const out = formatPicks(need, picks, real);
    expect(out).toContain('aurora_guide({"recipe": "look/picture-book"})');
    expect(out).not.toContain("start(");
  });
  test("a form without a skeleton gets the recipe call for the look", () => {
    const need = "rank laptops by what I care about, technical blueprint schematic";
    const picks = findRecipes(real, need, 1);
    expect(picks.form[0].recipe.name).toBe("ranking");
    expect(picks.look[0].recipe.name).toBe("blueprint");
    const out = formatPicks(need, picks, real);
    expect(out).toContain('aurora_guide({"recipe": "look/blueprint"})');
    expect(out).not.toContain("start(");
  });
  test("an axis with no match falls back to its default and says so; nothing matched opens with placeholders", () => {
    for (const need of ["zzqx", "ukulele riff trainer for a song"]) {
      const out = formatPicks(need, findRecipes(real, need, 1), real);
      for (const axis of ["form", "look", "motion"] as const) expect(out).toContain(`\`${axis}/${DEFAULTS[axis]}\``);
      expect(out.match(/default; nothing matched/g)?.length).toBe(3);
      expect(out.split("\n")[0]).toContain("Nothing matched; these are placeholders.");
    }
  });
  test("an unmatched look offers Fluid's start as the safe default, and no other concrete look", () => {
    for (const need of ["zzqx", "ukulele riff trainer for a song"]) {
      const out = formatPicks(need, findRecipes(real, need, 1), real);
      expect(DEFAULTS.look).toBe("fluid");
      expect(out).toContain('If unsure, Fluid is the safe default: start({"look": "fluid", "form": "explainer", "viewId": "<id>", "title": "<title>"})');
      expect(out.match(/start\(\{"look": "[a-z]/g)).toHaveLength(1);
      expect(out).toContain("renders a working page in it. Then change its words");
      expect(out).not.toContain('aurora_guide({"recipe": "look/');
      expect(out).toContain("No look matched this subject");
      expect(out).toContain("references/design-language.md");
      expect(out).toContain('aurora_guide({"find"');
      // recipes stay optional
      expect(out).toContain("These are suggestions, not rules");
    }
  });
  test("a form-only match with a skeleton offers start with a look you choose, and Fluid as the safe default", () => {
    const need = "a daily status board for my team";
    const picks = findRecipes(real, need, 1);
    expect(picks.form[0].recipe.name).toBe("monitor");
    expect(picks.look[0].score).toBe(0);
    const out = formatPicks(need, picks, real);
    expect(out).toMatch(/start\(\{"look": "<a look you choose>", "form": "monitor".*renders a working page in this form\. Then change its words/);
    expect(out.match(/Then change its words/g)).toHaveLength(1);
    expect(out).toContain("(blueprint, editorial-paper, fluid, neon-lowpoly, paper-cutout, seismograph, silent-film)");
    expect(out).toContain('If unsure, Fluid is the safe default: start({"look": "fluid", "form": "monitor"');
    expect(out).not.toContain('aurora_guide({"recipe": "look/');
    expect(out.split("\n")[0]).not.toContain("placeholders");
  });
  test("a form without a skeleton and no look match gets Fluid's recipe as the safe default", () => {
    const need = "a lookup of every entry";
    const picks = findRecipes(real, need, 1);
    expect(picks.form[0].recipe.name).toBe("reference");
    expect(picks.look[0].score).toBe(0);
    const out = formatPicks(need, picks, real);
    expect(out).toContain('If unsure, Fluid is the safe default: aurora_guide({"recipe": "look/fluid"})');
    expect(out).not.toContain("start(");
  });
  test("a dashboard of server errors this week still gets start(seismograph, monitor)", () => {
    const need = "dashboard of server errors this week";
    const out = formatPicks(need, findRecipes(real, need, 1), real);
    expect(out).toContain('start({"look": "seismograph", "form": "monitor"');
  });
  test("the loop step named after start is the loop's add-with-patch step, in find.ts and the guide alike", async () => {
    const { generateSkillFiles } = await import("../src/skill.ts");
    const skill = generateSkillFiles()["SKILL.md"];
    const loop = skill.slice(skill.indexOf("## The loop"));
    expect(loop).toMatch(new RegExp(`^${LOOP_STEP_AFTER_START}\\. \\*\\*Add\\*\\* the remaining items with \`patch\``, "m"));
    const start = skill.slice(skill.indexOf("## Start from a recipe"), skill.indexOf("## The loop"));
    expect(start).toContain(`from step ${LOOP_STEP_AFTER_START} of the loop`);
    expect(loop).toContain(`in order (after \`start\`, from step ${LOOP_STEP_AFTER_START})`);
    const need = "dashboard of server errors this week";
    expect(formatPicks(need, findRecipes(real, need, 1), real)).toContain(`from step ${LOOP_STEP_AFTER_START} of the loop`);
  });
  test("under 1,500 characters for a huge need and long pack titles", () => {
    const need = Array.from({ length: 400 }, (_, i) => `word${i} technical drawing scroll kids`).join(" ");
    const big = real.map((r) => ({ ...r, title: r.title + " very long title".repeat(30) }));
    expect(formatPicks(need, findRecipes(big, need, 1), big).length).toBeLessThan(1500);
  });
});

describe("what if and save/saving/savings", () => {
  test("save, saving, savings and saved stem alike", () => {
    expect(new Set(["save", "saving", "savings", "saved"].map(stem)).size).toBe(1);
  });
  test('"what if I save 500 a month" picks form/what-if first', () => {
    expect(findRecipes(recipes(), "what if I save 500 a month", 1).form[0].recipe.name).toBe("what-if");
  });
});
