import { expect, test } from "vitest";
import { SPRINGS, project, rubberband, relativeVelocity, nearest } from "../sandbox/kit/fluid.ts";

test("spring presets", () => {
  expect(SPRINGS.default).toEqual({ type: "spring", bounce: 0, duration: 0.4 });
  expect(SPRINGS.momentum).toEqual({ type: "spring", bounce: 0.2, duration: 0.4 });
  expect(SPRINGS.snappy).toEqual({ type: "spring", bounce: 0, duration: 0.25 });
  expect(SPRINGS.gentle).toEqual({ type: "spring", bounce: 0, duration: 0.6 });
});

test("project maps velocity to travel distance", () => {
  expect(Math.abs(project(1000) - 499)).toBeLessThan(0.5);
  expect(Math.abs(project(-1000) + 499)).toBeLessThan(0.5);
  expect(project(0)).toBe(0);
});

test("rubberband dampens overshoot and keeps its sign", () => {
  expect(rubberband(100, 400)).toBeCloseTo(48.35, 1);
  expect(rubberband(-100, 400)).toBeCloseTo(-48.35, 1);
  expect(rubberband(0, 400)).toBe(0);
});

test("relativeVelocity is velocity over distance to target", () => {
  expect(relativeVelocity(200, 0, 100)).toBe(2);
  expect(relativeVelocity(5, 10, 10)).toBe(0);
});

test("nearest picks the closest snap point", () => {
  expect(nearest([0, 100, 200], 140)).toBe(100);
});
