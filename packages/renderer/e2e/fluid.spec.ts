import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

const frame = (page: Page, item = "d") => page.frameLocator(`[data-item="${item}"] iframe`);
const design = (app: string) => ({ type: "design", framework: "react", height: 420, files: { "App.tsx": app } });

async function show(page: Page, request: APIRequestContext, id: string, app: string) {
  await page.goto(`/#${id}`);
  await expect(page.locator(".conn.up")).toBeVisible();
  const r = await request.post("/api/views", { data: { view: { v: 2, id, title: "Fluid", sections: [{ id: "s", layout: "grid", items: [{ id: "d", span: 12, c: design(app) }] }] } } });
  expect(r.status(), await r.text()).toBe(200);
}

// A Draggable box 160px in from the left, with its settled value written to #settled.
const DRAG_APP = (props: string) => `
import { useState } from "react";
import { Draggable } from "aurora/kit";
export default function App() {
  const [v, setV] = useState("none");
  return (
    <div style={{ padding: "40px 0 0 160px", height: 300 }}>
      <Draggable ${props} onSettle={(x) => setV(String(Math.round(x)))}>
        <div id="box" style={{ width: 60, height: 60, background: "var(--accent)" }} />
      </Draggable>
      <output id="settled">{v}</output>
    </div>
  );
}`;

async function grab(page: Page, request: APIRequestContext, id: string, props: string) {
  await show(page, request, id, DRAG_APP(props));
  const box = frame(page).locator("#box");
  await expect(box).toBeVisible();
  const b = (await box.boundingBox())!;
  return { box, x: b.x + b.width / 2, y: b.y + b.height / 2, left: b.x };
}

test("a quick fling past the middle snap settles on the far one", async ({ page, request }) => {
  const { x, y } = await grab(page, request, "fl1", "snaps={[0, 200, 400]}");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y, { steps: 1 });
  await page.mouse.move(x + 80, y, { steps: 1 });
  await page.mouse.move(x + 120, y, { steps: 1 });
  await page.mouse.up();
  await expect(frame(page).locator("#settled")).toHaveText("400");
});

test("a slow drag settles on the nearest snap", async ({ page, request }) => {
  const { x, y } = await grab(page, request, "fl2", "snaps={[0, 200, 400]}");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 150, y, { steps: 15 });
  await page.waitForTimeout(300);
  await page.mouse.up();
  await expect(frame(page).locator("#settled")).toHaveText("200");
});

test("dragging past the bounds rubber-bands", async ({ page, request }) => {
  const { box, x, y, left } = await grab(page, request, "fl3", "bounds={[0, 400]}");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 100, y, { steps: 10 });
  const travel = left - (await box.boundingBox())!.x;
  await page.mouse.up();
  expect(travel).toBeGreaterThan(5);
  expect(travel).toBeLessThan(60);
  await expect(frame(page).locator("#settled")).toHaveText("0");
});

test("a fast release carries its speed into the spring", async ({ page, request }) => {
  // Both releases land on the 200 snap; the fast one should have moved further ~50ms after letting go.
  const travelAfterRelease = async (id: string, fast: boolean) => {
    const { box, x, y } = await grab(page, request, id, "snaps={[0, 200]} bounds={[0, 200]}");
    await page.mouse.move(x, y);
    await page.mouse.down();
    if (fast) {
      await page.mouse.move(x + 60, y, { steps: 1 });
      await page.mouse.move(x + 120, y, { steps: 1 });
    } else {
      await page.mouse.move(x + 120, y, { steps: 10 });
      await page.waitForTimeout(300);
    }
    const at = (await box.boundingBox())!.x;
    await page.mouse.up();
    await page.waitForTimeout(50);
    const moved = (await box.boundingBox())!.x - at;
    await expect(frame(page).locator("#settled")).toHaveText("200");
    return moved;
  };
  const slow = await travelAfterRelease("fl8a", false);
  const fast = await travelAfterRelease("fl8b", true);
  expect(fast).toBeGreaterThan(slow + 5);
});

test("Press scales down while held", async ({ page, request }) => {
  await show(page, request, "fl4", `
import { Press } from "aurora/kit";
export default function App() { return <div style={{ padding: 40 }}><Press><button id="b" style={{ width: 120, height: 48 }}>Go</button></Press></div>; }`);
  const btn = frame(page).locator("#b");
  await expect(btn).toBeVisible();
  const b = (await btn.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(300);
  const width = (await btn.boundingBox())!.width;
  await page.mouse.up();
  expect(width).toBeLessThan(b.width - 1);
});

const MAT_APP = `
import { useState } from "react";
import { Materialize } from "aurora/kit";
export default function App() {
  const [on, setOn] = useState(true);
  return <div style={{ padding: 40 }}><button id="t" onClick={() => setOn(!on)}>toggle</button><Materialize show={on}><p id="m">hello</p></Materialize></div>;
}`;

test("Materialize removes its content when hidden", async ({ page, request }) => {
  await show(page, request, "fl5", MAT_APP);
  const f = frame(page);
  await expect(f.locator("#m")).toBeVisible();
  await f.locator("#t").click();
  await page.waitForTimeout(1000);
  await expect(f.locator("#m")).toHaveCount(0);
});

test("with reduced motion, spring Reveal has no transform and Materialize does not scale", async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await show(page, request, "fl6", `
import { useLayoutEffect, useRef, useState } from "react";
import { Reveal, Materialize } from "aurora/kit";
export default function App() {
  const ref = useRef<HTMLDivElement>(null);
  const [first, setFirst] = useState("");
  const [on, setOn] = useState(true);
  useLayoutEffect(() => { requestAnimationFrame(() => setFirst(getComputedStyle(ref.current!.firstElementChild!).transform)); }, []);
  return <div style={{ padding: 40 }}>
    <div ref={ref}><Reveal spring><p>hi</p></Reveal></div>
    <output id="first">{first}</output>
    <button id="t" onClick={() => setOn(!on)}>toggle</button>
    <Materialize show={on}><p id="m">hello</p></Materialize>
  </div>;
}`);
  const f = frame(page);
  await expect(f.locator("#first")).toHaveText("none");
  await expect(f.locator("#m")).toBeVisible();
  const m = () => f.locator("#m").evaluate((el) => getComputedStyle(el.parentElement!).transform);
  expect(await m()).toBe("none");
  await f.locator("#t").click();
  await f.locator("#t").click();
  await expect(f.locator("#m")).toBeVisible();
  expect(await m()).toBe("none");
});

test("Grab momentum coasts after a throw, but not with reduced motion", async ({ page, request }) => {
  const app = `import { Scene, Metal, Grab, useClock } from "aurora/kit";
export default function App() {
  const clock = useClock({ period: 100000, speed: 1, playing: false });
  return (
    <div>
      <div style={{ height: 300 }}><Scene autoRotate={false}><Grab clock={clock} momentum><mesh><boxGeometry args={[3, 3, 3]} /><Metal /></mesh></Grab></Scene></div>
      <p id="t">{Math.round(clock.t)}</p>
    </div>
  );
}`;
  // time gained after letting go of a quick throw
  const coast = async (id: string) => {
    await show(page, request, id, app);
    const f = frame(page);
    await expect(f.locator("#t")).toHaveText("0");
    const c = (await f.locator("canvas").boundingBox())!;
    const x = c.x + c.width / 2, y = c.y + c.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 40, y, { steps: 1 });
    await page.mouse.move(x + 80, y, { steps: 1 });
    await page.mouse.up();
    const at = Number(await f.locator("#t").textContent());
    await page.waitForTimeout(600);
    return Number(await f.locator("#t").textContent()) - at;
  };
  expect(await coast("gm1")).toBeGreaterThan(5);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await coast("gm2")).toBe(0);
});

test("Reveal without spring keeps today's 0.6s tween", async ({ page, request }) => {
  await show(page, request, "fl7", `
import { useLayoutEffect, useRef, useState } from "react";
import { Reveal } from "aurora/kit";
export default function App() {
  const ref = useRef<HTMLDivElement>(null);
  const [took, setTook] = useState("");
  useLayoutEffect(() => {
    const t0 = performance.now();
    const tick = () => {
      const el = ref.current!.firstElementChild!;
      if (getComputedStyle(el).opacity === "1") setTook(((performance.now() - t0) / 1000).toFixed(2));
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, []);
  return <div style={{ padding: 40 }}><div ref={ref}><Reveal><p>hi</p></Reveal></div><output id="took">{took}</output></div>;
}`);
  const took = frame(page).locator("#took");
  await expect(took).not.toHaveText("");
  const s = Number(await took.textContent());
  expect(s).toBeGreaterThan(0.45);
  expect(s).toBeLessThan(0.75);
});
