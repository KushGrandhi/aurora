import { expect, test, type APIRequestContext, type CDPSession, type Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";

// Style elements: the shared effects (stepped time, line boil, film grain) that the paper, film and neon elements build on.

const frame = (page: Page, item = "d") => page.frameLocator(`[data-item="${item}"] iframe`);
const design = (app: string) => ({ type: "design", framework: "react", files: { "App.tsx": app } });
const EFFECTS = readFileSync(new URL("./fixtures/elements/effects.tsx", import.meta.url), "utf8");

async function show(page: Page, request: APIRequestContext, id: string, app: string, more: unknown[] = []) {
  await page.goto(`/#${id}`);
  await expect(page.locator(".conn.up")).toBeVisible();
  const items = [{ id: "d", span: 12, c: design(app) }, ...more];
  const r = await request.post("/api/views", { data: { view: { v: 2, id, title: "Elements", sections: [{ id: "s", layout: "grid", items }] } } });
  expect(r.status(), await r.text()).toBe(200);
}

const STEPPED_APP = `
import { useStepped } from "aurora/kit";
export default function App() {
  const { frame, t, jitter } = useStepped(12, { jitter: 2 });
  const [dx, dy, rot] = jitter(3);
  return <div style={{ padding: 20 }}><output id="f" data-t={t} data-j={[dx, dy, rot].join(",")} data-j2={jitter(3).join(",")}>{frame}</output></div>;
}`;

// frames counted over 2 s inside the design, and the jitter it reports
const ticks = (page: Page) => frame(page).locator("#f").evaluate(async (el) => {
  const read = () => Number(el.textContent);
  const a = read();
  await new Promise((r) => setTimeout(r, 2000));
  return { perSecond: (read() - a) / 2, j: el.getAttribute("data-j")!, j2: el.getAttribute("data-j2")! };
});

test("useStepped ticks about 12 times a second with a stable per-frame jitter, and freezes under reduced motion", async ({ page, request }) => {
  await show(page, request, "el1", STEPPED_APP);
  await expect(frame(page).locator("#f")).toBeVisible();
  const run = await ticks(page);
  expect(run.perSecond).toBeGreaterThanOrEqual(10);
  expect(run.perSecond).toBeLessThanOrEqual(14);
  expect(run.j).toBe(run.j2); // the same seed in the same frame gives the same offset
  const [dx, dy, rot] = run.j.split(",").map(Number);
  expect(Math.abs(dx)).toBeLessThanOrEqual(2);
  expect(Math.abs(dy)).toBeLessThanOrEqual(2);
  expect(Math.abs(dx) + Math.abs(dy) + Math.abs(rot)).toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await show(page, request, "el2", STEPPED_APP);
  await expect(frame(page).locator("#f")).toBeVisible();
  const still = await ticks(page);
  expect(still.perSecond).toBe(0);
  expect(still.j).toBe("0,0,0");
});

const GRAIN_APP = `
import { useState } from "react";
import { Grain } from "aurora/kit";
export default function App() {
  const [on, setOn] = useState(true);
  return <div style={{ padding: 20, height: 300 }}>
    <button id="t" onClick={() => setOn(!on)}>toggle</button>
    {on && <><Grain /><Grain opacity={0.5} tone="cool" /></>}
  </div>;
}`;

test("Grain mounts one canvas for the page even when used twice, never above 0.08, and leaves when the last one goes", async ({ page, request }) => {
  await show(page, request, "el3", GRAIN_APP);
  const f = frame(page);
  await expect(f.locator("canvas")).toHaveCount(1);
  const c = f.locator("canvas[data-kit-grain]");
  await expect(c).toHaveCount(1);
  const info = await c.evaluate((el: HTMLCanvasElement) => ({ pe: getComputedStyle(el).pointerEvents, pos: getComputedStyle(el).position, op: Number(el.dataset.opacity), tone: el.dataset.tone, w: el.width, cw: el.clientWidth }));
  expect(info).toMatchObject({ pe: "none", pos: "fixed", op: 0.08, tone: "cool" }); // the second Grain's options, clamped
  expect(info.w).toBe(info.cw); // CSS-pixel resolution, not device pixels
  // never animated SVG noise
  await expect(f.locator("feTurbulence")).toHaveCount(0);
  // stepped: the canvas content changes over time
  const sample = () => c.evaluate((el: HTMLCanvasElement) => Array.from(el.getContext("2d")!.getImageData(0, 0, 8, 1).data).join(","));
  const a = await sample();
  await expect.poll(sample).not.toBe(a);
  await f.locator("#t").click();
  await expect(f.locator("canvas")).toHaveCount(0);
});

const BOIL_APP = `
import { Boil } from "aurora/kit";
export default function App() {
  return <div style={{ padding: 20 }}><Boil amount={2}><svg width="120" height="80"><path d="M10 40 C40 10 80 70 110 40" stroke="black" fill="none" strokeWidth="2" /></svg></Boil></div>;
}`;

const seeds = (page: Page) => frame(page).locator("[data-kit-boil]").evaluate(async (el) => {
  const id = getComputedStyle(el).filter.match(/#([^"')]+)/)![1];
  const seed = () => document.getElementById(id)!.querySelector("feTurbulence")!.getAttribute("seed");
  const out = new Set<string | null>();
  const end = performance.now() + 600;
  while (performance.now() < end) { out.add(seed()); await new Promise((r) => setTimeout(r, 20)); }
  return out.size;
});

test("Boil re-seeds its filter between frames, and holds it under reduced motion", async ({ page, request }) => {
  await show(page, request, "el4", BOIL_APP);
  await expect(frame(page).locator("[data-kit-boil] svg")).toBeVisible();
  expect(await seeds(page)).toBeGreaterThan(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await show(page, request, "el5", BOIL_APP);
  await expect(frame(page).locator("[data-kit-boil] svg")).toBeVisible();
  expect(await seeds(page)).toBe(1);
});

type Run = { p95: number; over20: number; raster: number; paint: number; gpu: number; dropped: number };

// 3 s of continuous scrolling under a Chrome trace: frame intervals from rAF, raster/paint/GPU time from the trace.
async function scrollTrace(page: Page, cdp: CDPSession): Promise<Run> {
  const throttle = Number(process.env.AURORA_PERF_THROTTLE ?? 1); // e.g. 4 for a low-end phone; the asserts assume 1
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  type Ev = { name: string; ph: string; dur?: number; args?: { frame_reporter?: { state?: string } } };
  const events: Ev[] = [];
  const onData = (e: { value: unknown[] }) => { events.push(...(e.value as Ev[])); };
  cdp.on("Tracing.dataCollected", onData);
  const done = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
  await cdp.send("Tracing.start", { categories: "cc,viz,benchmark,disabled-by-default-devtools.timeline,devtools.timeline,toplevel,gpu", transferMode: "ReportEvents" });
  const gaps = await page.evaluate(async () => {
    const out: number[] = [];
    const end = performance.now() + 3000;
    let dir = 1, last = 0;
    await new Promise<void>((res) => {
      const f = (t: number) => {
        if (last) out.push(t - last);
        last = t;
        if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) dir = -1;
        if (scrollY <= 0) dir = 1;
        scrollBy(0, 9 * dir);
        if (t < end) requestAnimationFrame(f); else res();
      };
      requestAnimationFrame(f);
    });
    return out;
  });
  await cdp.send("Tracing.end");
  await done;
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  cdp.off("Tracing.dataCollected", onData);
  const ms = (n: string) => +(events.filter((e) => e.name === n && e.ph === "X").reduce((a, e) => a + (e.dur ?? 0), 0) / 1000).toFixed(1);
  const sorted = [...gaps].sort((a, b) => a - b);
  const dropped = events.filter((e) => e.name === "PipelineReporter" && e.ph === "b" && /DROPPED/.test(e.args?.frame_reporter?.state ?? "")).length;
  return { p95: +sorted[Math.floor(sorted.length * 0.95)].toFixed(1), over20: gaps.filter((g) => g > 20).length, raster: ms("RasterTask"), paint: ms("Paint"), gpu: ms("GPUTask"), dropped };
}

const GRAIN_ONLY = EFFECTS.replace("<Boil amount={1.5}><Sketch /></Boil>", "<Sketch />");
const BOIL_ONLY = EFFECTS.replace('<Grain tone="warm" />', "");
const PLAIN = EFFECTS.replace('<Grain tone="warm" />', "").replace("<Boil amount={1.5}><Sketch /></Boil>", "<Sketch />");
const filler = (n: number) => ({ id: `t${n}`, span: 12, c: { type: "text", md: "More notes from the river bank, written up later in the day. ".repeat(30) } });

test("the effects page scrolls at phone width with frames under 20 ms, and the trace shows what grain and boil cost", async ({ page, request }) => {
  test.setTimeout(90_000);
  expect(PLAIN).not.toContain("<Grain");
  expect(PLAIN).not.toContain("<Boil");
  const shots = "test-results/elements";
  mkdirSync(shots, { recursive: true });

  await page.setViewportSize({ width: 1440, height: 900 });
  await show(page, request, "el6", EFFECTS, [filler(1), filler(2)]);
  await expect(frame(page).locator("canvas[data-kit-grain]")).toHaveCount(1);
  await expect(frame(page).locator("[data-kit-boil] svg")).toBeVisible();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${shots}/effects-desktop.png` });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${shots}/effects-phone.png` });
  // Grain's DOM is one canvas and no animated noise filter; Boil's one filter is the only feTurbulence on the page
  await expect(frame(page).locator("canvas")).toHaveCount(1);
  await expect(frame(page).locator("feTurbulence")).toHaveCount(1);

  const cdp = await page.context().newCDPSession(page);
  const withFx = await scrollTrace(page, cdp);

  const run = async (id: string, app: string) => {
    await show(page, request, id, app, [filler(1), filler(2)]);
    await expect(frame(page).locator("#title")).toBeVisible();
    await page.waitForTimeout(800);
    return scrollTrace(page, cdp);
  };
  const plain = await run("el7", PLAIN);
  const grainOnly = await run("el8", GRAIN_ONLY);
  const boilOnly = await run("el9", BOIL_ONLY);

  const perf = { withFx, grainOnly, boilOnly, plain };
  console.log(`[elements perf 390] ${JSON.stringify(perf)}`);
  test.info().annotations.push({ type: "perf", description: JSON.stringify(perf) });
  expect(withFx.p95).toBeLessThan(20);
  expect(withFx.over20).toBeLessThanOrEqual(Math.max(3, plain.over20 + 3));
  // grain and boil add little raster and paint over the same page without them
  expect(withFx.raster + withFx.paint).toBeLessThan(plain.raster + plain.paint + 150);
});

const TALL = EFFECTS.replace('padding: "32px 16px 48px"', 'padding: "32px 16px 48px", minHeight: 6000');
const TALL_PLAIN = PLAIN.replace('padding: "32px 16px 48px"', 'padding: "32px 16px 48px", minHeight: 6000');

// A design card grows with its content up to 2400 px (then it scrolls inside): the tallest card a reader scrolls past.
test("on a tall card the grain canvas covers what the reader sees, not the whole card, and scrolling stays under 20 ms", async ({ page, request }) => {
  test.setTimeout(90_000);
  expect(TALL).toContain("minHeight: 6000");
  await page.setViewportSize({ width: 390, height: 844 });
  const cdp = await page.context().newCDPSession(page);
  await show(page, request, "el11", TALL_PLAIN, [filler(1)]);
  const f = frame(page);
  const iframe = page.locator('[data-item="d"] iframe');
  await expect(f.locator("#title")).toBeVisible();
  await expect.poll(async () => (await iframe.boundingBox())!.height).toBeGreaterThanOrEqual(2399);
  await page.waitForTimeout(800);
  const tallPlain = await scrollTrace(page, cdp);

  await page.evaluate(() => scrollTo(0, 0));
  await show(page, request, "el10", TALL, [filler(1)]);
  const c = f.locator("canvas[data-kit-grain]");
  await expect(c).toHaveCount(1);
  await expect.poll(async () => (await iframe.boundingBox())!.height).toBeGreaterThanOrEqual(2399);
  await page.waitForTimeout(800);
  const tall = await scrollTrace(page, cdp);
  console.log(`[elements perf 390 tall] ${JSON.stringify({ tall, tallPlain })}`);
  test.info().annotations.push({ type: "perf", description: JSON.stringify({ tall, tallPlain }) });

  // the canvas is about a screen tall, and wherever the reader is in the card it covers the screen
  const card = await iframe.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, height: r.height }; });
  for (const y of [0, card.height / 2 - 422, card.height - 844]) {
    await page.evaluate((top) => scrollTo(0, top), card.top + y);
    await expect.poll(async () => {
      const b = (await c.boundingBox())!;
      return b.y <= 0.5 && b.y + b.height >= 844 - 0.5;
    }, { message: `covers the screen at ${y}` }).toBe(true);
    const px = await c.evaluate((el: HTMLCanvasElement) => ({ w: el.width, h: el.height, cw: el.clientWidth, ch: el.clientHeight }));
    expect(px.h).toBeLessThan(844 * 2);
    expect(px.w).toBe(px.cw); // still CSS-pixel resolution
    expect(px.h).toBe(px.ch);
  }
  expect(tall.p95).toBeLessThan(20);
  expect(tall.over20).toBe(0);
  expect(tall.raster + tall.paint).toBeLessThan(tallPlain.raster + tallPlain.paint + 150);
});
