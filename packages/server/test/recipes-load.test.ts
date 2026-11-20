import { describe, it, expect, vi } from "vitest";
import { fileURLToPath } from "node:url";
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseRecipe, loadRecipes, type Recipe } from "../src/recipes/load.ts";

const pack = (n: string) => fileURLToPath(new URL(`./fixtures/packs/${n}`, import.meta.url));
const fm = (lines: string, body = "Body\n") => `---\n${lines}\n---\n${body}`;
const ok = (r: Recipe | string): Recipe => { expect(typeof r).toBe("object"); return r as Recipe; };

describe("parseRecipe", () => {
  it("parses a valid text and keeps hosted markers", () => {
    const r = ok(parseRecipe(fm("title: T\nwhen: w: with colon\ntags: a, b", "x <!--hosted-->y<!--/hosted-->\n"), "look", "t"));
    expect(r.title).toBe("T");
    expect(r.when).toBe("w: with colon");
    expect(r.tags).toEqual(["a", "b"]);
    expect(r.body).toContain("<!--hosted-->");
  });
  it("rejects a missing when", () => {
    expect(parseRecipe(fm("title: T"), "look", "t")).toContain("when");
  });
  it("accepts CRLF", () => {
    expect(ok(parseRecipe("---\r\ntitle: T\r\nwhen: w\r\n---\r\nBody\r\n", "look", "t")).when).toBe("w");
  });
  it("accepts a BOM", () => {
    expect(ok(parseRecipe("﻿" + fm("title: T\nwhen: w"), "look", "t")).title).toBe("T");
  });
  it("accepts trailing spaces on ---", () => {
    expect(ok(parseRecipe("--- \ntitle: T\nwhen: w\n---  \nBody", "look", "t")).title).toBe("T");
  });
  it("strips matching quotes", () => {
    const r = ok(parseRecipe(fm('title: "Blueprint"\nwhen: \'w\'\ntags: "a", \'b\''), "look", "t"));
    expect([r.title, r.when, r.tags]).toEqual(["Blueprint", "w", ["a", "b"]]);
  });
  it("accepts [a, b]", () => {
    expect(ok(parseRecipe(fm("title: T\nwhen: w\ntags: [a, b]"), "look", "t")).tags).toEqual(["a", "b"]);
  });
  it("rejects '- ' list lines", () => {
    expect(parseRecipe(fm("title: T\nwhen: w\ntags:\n- a"), "look", "t")).toMatch(/- a.*comma-separated/);
  });
  it("rejects indented list lines", () => {
    expect(parseRecipe(fm("title: T\nwhen: w\ntags:\n  - a"), "look", "t")).toMatch(/indented/);
  });
  it("rejects a > value", () => {
    expect(parseRecipe(fm("title: T\nwhen: >\n  long"), "look", "t")).toMatch(/block value/);
  });
  it("rejects a | value", () => {
    expect(parseRecipe(fm("title: T\nwhen: |"), "look", "t")).toMatch(/block value/);
  });
  it("rejects a continuation line", () => {
    expect(parseRecipe(fm("title: T\nwhen: first\n  second"), "look", "t")).toMatch(/continuation/);
  });
  it("rejects a duplicate key", () => {
    expect(parseRecipe(fm("title: T\ntitle: U\nwhen: w"), "look", "t")).toMatch(/duplicate key "title"/);
  });
  it("rejects a line with no colon", () => {
    expect(parseRecipe(fm("title: T\nwhen: w\noops"), "look", "t")).toMatch(/no colon/);
  });
  it("ignores comment lines, even with a colon", () => {
    expect(ok(parseRecipe(fm("# note: x\ntitle: T\nwhen: w"), "look", "t")).title).toBe("T");
  });
  it("warns on an unknown key naming the nearest, and still loads", () => {
    const warn = vi.fn();
    const r = ok(parseRecipe(fm("title: T\nwhen: w\ntag: a, b"), "look", "t", warn));
    expect(r.title).toBe("T");
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/unknown key "tag".*"tags"/));
  });
});

describe("loadRecipes", () => {
  it("loads a pack recipe with its starter files", () => {
    const r = loadRecipes({ packDir: pack("good"), warn: () => {} }).find((x) => x.axis === "look" && x.name === "test-look")!;
    expect(r.source).toBe("pack");
    expect(r.files["App.tsx"]).toBeTruthy();
  });
  it("warns and skips an invalid recipe", () => {
    const warn = vi.fn();
    const list = loadRecipes({ packDir: pack("bad"), warn });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toBe(`aurora: recipe ${join(pack("bad"), "look", "broken")} skipped: missing required "when"`);
    expect(list.find((x) => x.name === "broken")).toBeUndefined();
  });
  it("lets a pack override a built-in and warns", () => {
    const warn = vi.fn();
    const r = loadRecipes({ packDir: pack("override"), warn }).find((x) => x.axis === "form" && x.name === "story")!;
    expect(r.body).toContain("OVERRIDE");
    expect(r.source).toBe("pack");
    expect(warn).toHaveBeenCalledWith("aurora: recipe form/story replaces built-in");
  });
  it("returns built-ins and warns once for a missing pack folder", () => {
    const warn = vi.fn();
    const list = loadRecipes({ packDir: "/does/not/exist", warn });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith("aurora: recipe /does/not/exist skipped: pack folder (AURORA_RECIPES_DIR) not found");
    expect(list.some((x) => x.source === "builtin")).toBe(true);
  });
  it("warns when pairs names no loaded recipe", () => {
    const warn = vi.fn();
    loadRecipes({ packDir: pack("pairs"), warn });
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/pairs "form\/nope"/));
    expect(warn).toHaveBeenCalledTimes(1);
  });
  it("loads a look with no starter folder, with empty files", () => {
    const d = mkdtempSync(join(tmpdir(), "rec-"));
    mkdirSync(join(d, "look/plain"), { recursive: true });
    writeFileSync(join(d, "look/plain/recipe.md"), fm("title: T\nwhen: w"));
    const r = loadRecipes({ packDir: d, warn: () => {} }).find((x) => x.name === "plain")!;
    expect(r.files).toEqual({});
  });
  it("skips a look whose starter lacks view.json, with a warning", () => {
    const d = mkdtempSync(join(tmpdir(), "rec-"));
    mkdirSync(join(d, "look/half/starter"), { recursive: true });
    writeFileSync(join(d, "look/half/recipe.md"), fm("title: T\nwhen: w"));
    writeFileSync(join(d, "look/half/starter/App.tsx"), "x");
    const warn = vi.fn();
    const list = loadRecipes({ packDir: d, warn });
    expect(list.find((x) => x.name === "half")).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(`aurora: recipe ${join(d, "look", "half")} skipped: starter/ must contain view.json`);
  });
  it("treats a constructor key as unknown, not duplicate", () => {
    const warn = vi.fn();
    const r = ok(parseRecipe(fm("title: T\nwhen: w\nconstructor: x"), "look", "t", warn));
    expect(r.title).toBe("T");
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/unknown key "constructor"/));
  });
  it("warns and carries on when an axis entry is a file", () => {
    const d = mkdtempSync(join(tmpdir(), "rec-"));
    writeFileSync(join(d, "look"), "not a folder");
    mkdirSync(join(d, "form/ok"), { recursive: true });
    writeFileSync(join(d, "form/ok/recipe.md"), fm("title: T\nwhen: w"));
    const warn = vi.fn();
    const list = loadRecipes({ packDir: d, warn });
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/look/));
    expect(list.some((x) => x.name === "ok")).toBe(true);
  });
  it("warns and skips on a broken symlink", () => {
    const d = mkdtempSync(join(tmpdir(), "rec-"));
    mkdirSync(join(d, "look"), { recursive: true });
    symlinkSync("/does/not/exist", join(d, "look/dangling"));
    const warn = vi.fn();
    expect(() => loadRecipes({ packDir: d, warn })).not.toThrow();
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(new RegExp(`^aurora: recipe ${join(d, "look", "dangling").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} skipped: `)));
  });
  it("warns once and loads the built-ins when the pack folder is a file", () => {
    const d = mkdtempSync(join(tmpdir(), "rec-"));
    const f = join(d, "pack.txt");
    writeFileSync(f, "not a folder");
    const warn = vi.fn();
    const list = loadRecipes({ packDir: f, warn });
    expect(warn.mock.calls).toEqual([[`aurora: recipe ${f} skipped: pack folder (AURORA_RECIPES_DIR) is not a directory`]]);
    expect(list.some((x) => x.source === "builtin")).toBe(true);
  });
  it("every loader warning starts with \"aurora: recipe \"", () => {
    const lines: string[] = [];
    const warn = (m: string) => lines.push(m);
    for (const n of ["bad", "override", "pairs"]) loadRecipes({ packDir: pack(n), warn });
    loadRecipes({ packDir: "/does/not/exist", warn });
    const d = mkdtempSync(join(tmpdir(), "rec-"));
    writeFileSync(join(d, "look"), "not a folder");
    mkdirSync(join(d, "form/Bad_Name"), { recursive: true });
    mkdirSync(join(d, "motion/k"), { recursive: true });
    writeFileSync(join(d, "motion/k/recipe.md"), fm("title: T\nwhen: w\ntag: x"));
    loadRecipes({ packDir: d, warn });
    expect(lines.length).toBeGreaterThanOrEqual(7);
    for (const l of lines) expect(l).toMatch(/^aurora: recipe \S+( skipped: | replaces built-in$|: )/);
  });
});
