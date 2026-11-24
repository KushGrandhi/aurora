import { expect, test } from "vitest";
import { edgePath, edgePaths } from "../sandbox/kit/paper.tsx";

// The points of an SVG path made of M/L commands.
const points = (d: string) => [...d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
// How far each point sits outside (or inside) the nearest side of the w×h box, in px.
const deviation = (d: string, w: number, h: number) => points(d).map(([x, y]) => Math.min(Math.abs(x), Math.abs(x - w), Math.abs(y), Math.abs(y - h)));
const topEdge = (d: string, w: number) => points(d).filter(([x, y]) => x > 20 && x < w - 20 && Math.abs(y) < 12);

test("the same seed and size give the same edge; another seed or edge gives another", () => {
  const a = edgePath(300, 180, 7, "torn");
  expect(edgePath(300, 180, 7, "torn")).toBe(a);
  expect(edgePath(300, 180, 8, "torn")).not.toBe(a);
  expect(edgePath(300, 180, 7, "deckle")).not.toBe(a);
  expect(edgePath(300, 180, 7, "cut")).toBe(edgePath(300, 180, 7, "cut"));
  expect(edgePath(300, 180, 7, "cut")).not.toBe(edgePath(300, 180, 9, "cut"));
  for (const e of ["torn", "cut", "deckle"] as const) {
    const d = edgePath(300, 180, 3, e);
    expect(d).toMatch(/^M[-\d. L]+Z$/);
    for (const [x, y] of points(d)) { expect(Number.isFinite(x)).toBe(true); expect(Number.isFinite(y)).toBe(true); }
  }
});

test("a torn edge wanders 2 to 6 px off the box, with the same amplitude at every size", () => {
  for (const [w, h] of [[160, 110], [480, 300], [1200, 500]]) {
    const dev = deviation(edgePath(w, h, 7, "torn"), w, h);
    const max = Math.max(...dev);
    expect(max).toBeGreaterThanOrEqual(2);
    expect(max).toBeLessThanOrEqual(6.5);
  }
});

test("a deckle edge is softer than a torn one; a scissor cut is long straight strokes with tiny wobble", () => {
  const w = 480, h = 300;
  const torn = Math.max(...deviation(edgePath(w, h, 4, "torn"), w, h));
  const deckle = Math.max(...deviation(edgePath(w, h, 4, "deckle"), w, h));
  expect(deckle).toBeLessThan(torn);
  expect(deckle).toBeGreaterThan(0.5);
  // cut: vertices every 6–14 px along the top, never far off the box
  const top = topEdge(edgePath(w, h, 4, "cut"), w).sort((a, b) => a[0] - b[0]);
  const gaps = top.slice(1).map((p, i) => p[0] - top[i][0]);
  expect(Math.min(...gaps)).toBeGreaterThanOrEqual(5.5);
  expect(Math.max(...gaps)).toBeLessThanOrEqual(14.5);
  expect(Math.max(...deviation(edgePath(w, h, 4, "cut"), w, h))).toBeLessThanOrEqual(4.5);
});

test("a torn edge is not one tooth repeated: the offsets along the top do not repeat", () => {
  const w = 600;
  const ys = topEdge(edgePath(w, 200, 11, "torn"), w).map(([, y]) => y.toFixed(1));
  // no run of 8 offsets appears twice
  const runs = new Set<string>();
  for (let i = 0; i + 8 <= ys.length; i++) {
    const k = ys.slice(i, i + 8).join(",");
    expect(runs.has(k)).toBe(false);
    runs.add(k);
  }
});

test("only a torn edge gets a fibre fringe, 1 to 3 px outside the colour, varying in width", () => {
  const w = 400, h = 240;
  expect(edgePaths(w, h, 5, "cut").fringe).toBeUndefined();
  expect(edgePaths(w, h, 5, "deckle").fringe).toBeUndefined();
  const { d, fringe } = edgePaths(w, h, 5, "torn");
  expect(d).toBe(edgePath(w, h, 5, "torn"));
  const a = points(d), b = points(fringe!);
  expect(b.length).toBe(a.length);
  const widths = a.map(([x, y], i) => Math.hypot(b[i][0] - x, b[i][1] - y));
  expect(Math.min(...widths)).toBeGreaterThanOrEqual(0.9);
  expect(Math.max(...widths)).toBeLessThanOrEqual(3.1);
  expect(Math.max(...widths) - Math.min(...widths)).toBeGreaterThan(1); // not a uniform outline
});

test("a tiny or empty box still gives a closed path", () => {
  expect(edgePath(0, 0, 1, "torn")).toMatch(/^M.*Z$/);
  expect(edgePath(4, 3, 1, "cut")).toMatch(/^M.*Z$/);
});
