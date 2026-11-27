import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { IMPORT_MAP } from "../src/design/libs.ts";
import { hdr, neonShadow, sunGaps } from "../sandbox/kit/neon-world.tsx";

const lock = JSON.parse(readFileSync(new URL("../../../package-lock.json", import.meta.url), "utf8"));
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("bloom libraries are pinned exactly, three stays under 0.188 (postprocessing's peer), and neither is importable by designs", () => {
  expect(pkg.dependencies["@react-three/postprocessing"]).toBe("2.19.1");
  expect(pkg.dependencies.postprocessing).toBe("6.39.6");
  const three = lock.packages["node_modules/three"].version as string;
  const [major, minor] = three.split(".").map(Number);
  expect(major).toBe(0);
  expect(minor).toBeLessThan(188);
  expect(lock.packages["node_modules/postprocessing"].version).toBe("6.39.6");
  expect(Object.keys(IMPORT_MAP).filter((k) => /postprocessing/.test(k))).toEqual([]);
});

test("a neon colour is HDR (above 1, so only neon blooms at threshold 1), scaled 2..6 by intensity, lighter on its core", () => {
  const c = hdr("#ff2bd6", 1, true);
  expect(Math.max(c.r, c.g, c.b)).toBeGreaterThan(3);
  const lo = hdr("#ff2bd6", 0, true), hi = hdr("#ff2bd6", 2, true);
  expect(Math.max(lo.r, lo.g, lo.b)).toBeGreaterThanOrEqual(2);
  expect(Math.max(hi.r, hi.g, hi.b)).toBeLessThanOrEqual(6.01);
  expect(hi.r).toBeGreaterThan(lo.r);
  // the core is lightened toward white: green rises from near zero
  expect(c.g / c.r).toBeGreaterThan(0.03 / 1);
  // a dark colour is pushed until it is bright enough to bloom (luminance over 1) at the default intensity
  const lum = (k: { r: number; g: number; b: number }) => 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b;
  expect(lum(c)).toBeGreaterThan(1);
  expect(lum(hdr("#8c1eff", 1, true))).toBeGreaterThan(1);
  // on the light stage the tube stays the deep colour it was given: no white core, nothing clipped above 1
  const day = hdr("#d0109c", 1, false), given = hdr("#d0109c", 0, false).multiplyScalar(1 / 0.9);
  expect(day.g / day.r).toBeLessThan(0.1);
  expect(Math.max(day.r, day.g, day.b)).toBeLessThanOrEqual(1);
  expect(day.r).toBeCloseTo(given.r, 3);
});

test("the sun's gaps: 6 to 9 horizontal cuts from just above its middle down, widening toward the bottom from about 2% to 9% of the radius", () => {
  const gaps = sunGaps();
  expect(gaps.length).toBeGreaterThanOrEqual(6);
  expect(gaps.length).toBeLessThanOrEqual(9);
  for (let i = 1; i < gaps.length; i++) {
    expect(gaps[i].y).toBeLessThan(gaps[i - 1].y); // further down
    expect(gaps[i].h).toBeGreaterThan(gaps[i - 1].h); // wider
  }
  // y is -1..1 over the disc: the cuts start above the middle, so they show above the horizon the sun sinks into
  expect(gaps[0].y).toBeGreaterThan(0.2);
  expect(gaps[0].y).toBeLessThanOrEqual(0.5);
  expect(gaps[0].h).toBeCloseTo(0.02, 2);
  expect(gaps.at(-1)!.h).toBeCloseTo(0.09, 2);
  expect(gaps.at(-1)!.y).toBeGreaterThan(-1);
});

test("neon type: a white core and three coloured tube layers, the reference's 2/6/14/28 px", () => {
  expect(neonShadow("#ff2bd6")).toBe("0 0 2px #fff, 0 0 6px #ff2bd6, 0 0 14px #ff2bd6, 0 0 28px #ff2bd6");
});
