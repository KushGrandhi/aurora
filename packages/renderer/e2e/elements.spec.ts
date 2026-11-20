import { expect, test, type APIRequestContext, type CDPSession, type Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";

// Style elements: the shared effects (stepped time, line boil, film grain) that the paper, film and neon elements build on.

const frame = (page: Page, item = "d") => page.frameLocator(`[data-item="${item}"] iframe`);
const design = (app: string) => ({ type: "design", framework: "react", files: { "App.tsx": app } });
const EFFECTS = readFileSync(new URL("./fixtures/elements/effects.tsx", import.meta.url), "utf8");
const FLUID = readFileSync(new URL("./fixtures/elements/fluid.tsx", import.meta.url), "utf8");

async function show(page: Page, request: APIRequestContext, id: string, app: string, more: unknown[] = [], view: Record<string, unknown> = {}) {
  await page.goto(`/#${id}`);
  await expect(page.locator(".conn.up")).toBeVisible();
  const items = [{ id: "d", span: 12, c: design(app) }, ...more];
  const r = await request.post("/api/views", { data: { view: { v: 2, id, title: "Elements", sections: [{ id: "s", layout: "grid", items }], ...view } } });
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

// ---- Fluid elements: Display, Segmented, Toggle, Sheet, Counter, Card, mesh surface ----

const SEG_APP = `
import { useState } from "react";
import { Segmented } from "aurora/kit";
export default function App() {
  const [v, setV] = useState("day");
  return <div style={{ padding: 24 }}>
    <Segmented value={v} onChange={setV} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]} />
    <output id="v">{v}</output>
  </div>;
}`;

test("Segmented: arrow keys move the selection, and its thumb travels on a spring and settles under it", async ({ page, request }) => {
  await show(page, request, "fx1", SEG_APP);
  const f = frame(page);
  const day = f.getByRole("radio", { name: "Day" });
  await expect(day).toHaveAttribute("aria-checked", "true");
  const thumb = f.locator("[data-kit-thumb]");
  const under = async (name: string) => {
    const t = (await thumb.boundingBox())!, b = (await f.getByRole("radio", { name }).boundingBox())!;
    return Math.abs(t.x - b.x) < 1.5 && Math.abs(t.width - b.width) < 1.5;
  };
  await expect.poll(() => under("Day")).toBe(true);
  await day.focus();
  // sample the thumb's x inside the frame while the key moves it: a spring passes through many positions
  const samples = thumb.evaluate((el) => new Promise<number[]>((res) => {
    const xs: number[] = [];
    const end = performance.now() + 700;
    const f = () => { xs.push(Math.round(el.getBoundingClientRect().x * 10) / 10); if (performance.now() < end) requestAnimationFrame(f); else res(xs); };
    requestAnimationFrame(f);
  }));
  await page.keyboard.press("ArrowRight");
  const xs = await samples;
  await expect(f.locator("#v")).toHaveText("week");
  await expect(f.getByRole("radio", { name: "Week" })).toBeFocused();
  await expect(f.getByRole("radio", { name: "Week" })).toHaveAttribute("aria-checked", "true");
  expect(new Set(xs).size).toBeGreaterThan(4); // it travelled, not snapped
  await expect.poll(() => under("Week")).toBe(true);
  await page.keyboard.press("ArrowRight");
  await expect(f.locator("#v")).toHaveText("month");
  await expect.poll(() => under("Month")).toBe(true);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(f.locator("#v")).toHaveText("day");
  await expect.poll(() => under("Day")).toBe(true);
});

const TOGGLE_APP = `
import { useState } from "react";
import { Toggle } from "aurora/kit";
export default function App() {
  const [on, setOn] = useState(false);
  return <div style={{ padding: 24, width: 320 }}><Toggle on={on} onChange={setOn} label="Wi-Fi" /><output id="v">{String(on)}</output></div>;
}`;

test("Toggle works by click, by dragging the knob past halfway (it follows the pointer), and by the Space key", async ({ page, request }) => {
  await show(page, request, "fx2", TOGGLE_APP);
  const f = frame(page);
  const sw = f.getByRole("switch", { name: "Wi-Fi" });
  const v = f.locator("#v");
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await sw.click();
  await expect(v).toHaveText("true");
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await sw.click();
  await expect(v).toHaveText("false");

  const knob = f.locator("[data-kit-knob]");
  await page.waitForTimeout(500);
  const k = (await knob.boundingBox())!;
  const x = k.x + k.width / 2, y = k.y + k.height / 2;
  // a short drag (under halfway) springs back off
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 6, y, { steps: 3 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  await expect(v).toHaveText("false");
  // past halfway: on, and the knob's left edge follows the pointer 1:1 while held
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(300); // the knob has widened
  await page.mouse.move(x + 8, y, { steps: 4 });
  const mid = (await knob.boundingBox())!;
  expect(Math.abs(mid.x - (k.x + 8))).toBeLessThan(1); // 1:1 even while wide
  await page.mouse.move(x + 15, y, { steps: 4 });
  await page.mouse.up();
  await expect(v).toHaveText("true");
  await page.waitForTimeout(500);
  // and back off by dragging the other way
  const k2 = (await knob.boundingBox())!;
  await page.mouse.move(k2.x + k2.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(k2.x + k2.width / 2 - 15, y, { steps: 5 });
  await page.mouse.up();
  await expect(v).toHaveText("false");

  // released outside the frame (no pointerup reaches it): coming back with no buttons ends the drag
  await page.waitForTimeout(500);
  const k3 = (await knob.boundingBox())!;
  const frameBox = (await page.locator('[data-item="d"] iframe').boundingBox())!;
  await page.mouse.move(k3.x + k3.width / 2, y);
  await page.mouse.down();
  await page.waitForTimeout(300);
  await page.mouse.move(k3.x + k3.width / 2 + 5, y, { steps: 3 });
  await page.mouse.move(k3.x + k3.width / 2 + 5, frameBox.y - 40, { steps: 2 }); // out of the frame, above it
  await page.mouse.up();
  await page.mouse.move(k3.x + k3.width / 2 + 5, y, { steps: 3 }); // back over the switch, no buttons held
  await expect.poll(async () => Math.round((await knob.boundingBox())!.width)).toBe(27); // no longer held wide
  await page.waitForTimeout(400);
  const rest = (await knob.boundingBox())!.x;
  await page.mouse.move(k3.x + 60, y, { steps: 4 }); // a later hover
  await page.waitForTimeout(200);
  expect(Math.abs((await knob.boundingBox())!.x - rest)).toBeLessThan(0.5); // doesn't follow it
  await expect(v).toHaveText("false");

  await sw.focus();
  await page.keyboard.press("Space");
  await expect(v).toHaveText("true");
  await page.keyboard.press("Space");
  await expect(v).toHaveText("false");
});

const SHEET_APP = `
import { useState } from "react";
import { Sheet } from "aurora/kit";
export default function App() {
  const [open, setOpen] = useState(false);
  return <div style={{ minHeight: 800, padding: 24 }}>
    <button id="open" onClick={() => setOpen(true)}>Open</button>
    <button id="after">After</button>
    <Sheet open={open} onClose={() => setOpen(false)} detents={[0.4, 0.9]}>
      <h2 style={{ margin: 0 }}>Details</h2>
      <button id="inner">Inner</button>
      <button id="inner2">Two</button>
    </Sheet>
  </div>;
}`;

async function openSheet(page: Page, request: APIRequestContext, id: string) {
  await show(page, request, id, SHEET_APP);
  const f = frame(page);
  await f.locator("#open").click();
  const sheet = f.locator("[data-kit-sheet]");
  await expect(sheet).toHaveAttribute("data-detent", "0");
  return { f, sheet };
}

// drag the sheet by its grabber: dy px in `steps` moves, optionally pausing before release (no flick)
async function dragSheet(page: Page, f: ReturnType<typeof frame>, dy: number, o: { steps: number; pause?: number }) {
  const g = (await f.locator("[data-kit-sheet-handle]").boundingBox())!;
  const x = g.x + g.width / 2, y = g.y + g.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= o.steps; i++) await page.mouse.move(x, y + (dy * i) / o.steps);
  if (o.pause) await page.waitForTimeout(o.pause);
  return { y, release: () => page.mouse.up() };
}

test("Sheet: a flick lands on the detent its projection is nearest; a slow drag of the same distance does not", async ({ page, request }) => {
  const { f, sheet } = await openSheet(page, request, "fx3");
  // ~90px up out of ~400 between detents: without projection the nearest detent is still the first
  const slow = await dragSheet(page, f, -90, { steps: 9, pause: 300 });
  await slow.release();
  await expect(sheet).toHaveAttribute("data-detent", "0");
  const flick = await dragSheet(page, f, -90, { steps: 3 });
  await flick.release();
  await expect(sheet).toHaveAttribute("data-detent", "1");
});

test("Sheet: dragging past the top detent rubber-bands, Esc closes it, focus is trapped inside and returns to the opener", async ({ page, request }) => {
  const { f, sheet } = await openSheet(page, request, "fx4");
  await expect(sheet).toHaveAttribute("role", "dialog");
  await expect(sheet).toHaveAttribute("aria-modal", "true");
  // focus moved into the sheet, and the page behind is inert
  await expect.poll(() => sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  expect(await f.locator("#open").evaluate((el) => !!el.closest("[inert]"))).toBe(true);
  // Tab cycles inside the sheet
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Tab");
    expect(await sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await f.locator("[data-kit-sheet-handle]").click(); // the grabber cycles detents
  await expect(sheet).toHaveAttribute("data-detent", "1");
  const top = (await sheet.boundingBox())!.y;
  const drag = await dragSheet(page, f, -45, { steps: 9 });
  const moved = top - (await sheet.boundingBox())!.y;
  await drag.release();
  expect(moved).toBeGreaterThan(5);
  expect(moved).toBeLessThan(45 * 0.7); // resisted: well short of the 45px pulled
  await expect(sheet).toHaveAttribute("data-detent", "1");
  await expect.poll(async () => Math.abs((await sheet.boundingBox())!.y - top)).toBeLessThan(1.5);
  // pulled right out of the frame (where the pointer stops reaching the design): it lets go and springs back
  const out = await dragSheet(page, f, -200, { steps: 10 });
  await out.release();
  await expect(sheet).toHaveAttribute("data-detent", "1");
  await expect.poll(async () => Math.abs((await sheet.boundingBox())!.y - top)).toBeLessThan(1.5);

  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(f.locator("#open")).toBeFocused();
  expect(await f.locator("#open").evaluate((el) => !!el.closest("[inert]"))).toBe(false);
});

test("Sheet leaves the way it came: down past the bottom edge, not a fade or a different side", async ({ page, request }) => {
  const { f, sheet } = await openSheet(page, request, "fx5");
  const open = (await sheet.boundingBox())!;
  const track = sheet.evaluate((el) => new Promise<{ x: number; y: number }[]>((res) => {
    const out: { x: number; y: number }[] = [];
    const end = performance.now() + 500;
    const f = () => { if (!el.isConnected) return res(out); const r = el.getBoundingClientRect(); out.push({ x: r.x, y: r.y }); if (performance.now() < end) requestAnimationFrame(f); else res(out); };
    requestAnimationFrame(f);
  }));
  await page.keyboard.press("Escape");
  const path = await track;
  expect(path.length).toBeGreaterThan(3);
  for (const p of path) expect(Math.abs(p.x - (open.x - (await page.locator('[data-item="d"] iframe').boundingBox())!.x))).toBeLessThan(1.5);
  for (let i = 1; i < path.length; i++) expect(path[i].y).toBeGreaterThanOrEqual(path[i - 1].y - 0.5); // only ever downward
  await expect(sheet).toHaveCount(0);
});

const COUNTER_APP = `
import { useState } from "react";
import { Counter, Surface } from "aurora/kit";
export default function App() {
  const [n, setN] = useState(1280);
  return <div style={{ position: "relative", padding: 24, fontSize: 40, height: 200 }}>
    <Surface kind="mesh" />
    <button id="b" onClick={() => setN(98431)}>go</button>
    <Counter value={n} />
  </div>;
}`;

// the digits the rolling columns actually show, read from where each column sits in its window
const shown = (f: ReturnType<typeof frame>) => f.locator("[data-kit-counter]").first().evaluate((root) => {
  const overlay = root.querySelector("[data-kit-roll]")!;
  return Array.from(overlay.children).map((c) => {
    const col = c.querySelector("[data-kit-digits]") as HTMLElement | null;
    if (!col) return c.textContent;
    const step = col.getBoundingClientRect().height / 10;
    return String(Math.round((c.getBoundingClientRect().top - col.getBoundingClientRect().top) / step));
  }).join("");
});

test("Counter rolls its digits on a spring, and under reduced motion shows the final value at once", async ({ page, request }) => {
  await show(page, request, "fx6", COUNTER_APP);
  const f = frame(page);
  await expect.poll(() => shown(f)).toBe("1,280");
  await expect(f.locator("[data-kit-counter-text]")).toHaveText("1,280");
  expect(await f.locator("[data-kit-counter]").evaluate((el) => getComputedStyle(el).fontVariantNumeric)).toContain("tabular-nums");
  // the mesh surface drifts when motion is allowed
  expect(await f.locator('[data-surface="mesh"] > div').first().evaluate((el) => getComputedStyle(el).animationName)).not.toBe("none");
  const mid = await f.locator("#b").evaluate(async (b) => {
    (b as HTMLButtonElement).click();
    await new Promise((r) => setTimeout(r, 80));
    return document.querySelector("[data-kit-digits]")!.getAttribute("style");
  });
  expect(mid).toBeTruthy();
  await expect.poll(() => shown(f)).toBe("98,431");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await show(page, request, "fx7", COUNTER_APP);
  await expect.poll(() => shown(f)).toBe("1,280");
  const after = await f.locator("#b").evaluate(async (b) => {
    (b as HTMLButtonElement).click();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return null;
  });
  expect(after).toBeNull();
  expect(await shown(f)).toBe("98,431"); // two frames later: already there
  await expect(f.locator("[data-kit-counter-text]")).toHaveText("98,431");
  expect(await f.locator('[data-surface="mesh"] > div').first().evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
});

const TYPE_APP = `
import { Display } from "aurora/kit";
export default function App() {
  return <div style={{ padding: 24 }}>
    <Display size="hero">Sound, shaped around you.</Display>
    <Display size="title">Title</Display>
    <Display size="body">Body copy.</Display>
    <Display size="caption">Caption</Display>
  </div>;
}`;

test("Display: hero type is tight (negative tracking, line height near 1) and captions open slightly", async ({ page, request }) => {
  await show(page, request, "fx8", TYPE_APP);
  const f = frame(page);
  const hero = f.locator("h1");
  await expect(hero).toHaveText("Sound, shaped around you.");
  const m = await hero.evaluate((el) => { const s = getComputedStyle(el); return { ls: parseFloat(s.letterSpacing), fs: parseFloat(s.fontSize), lh: parseFloat(s.lineHeight), wrap: s.textWrap || (s as unknown as Record<string, string>).textWrapStyle, w: Number(s.fontWeight) }; });
  expect(m.ls).toBeLessThan(0);
  expect(m.ls / m.fs).toBeCloseTo(-0.03, 2);
  expect(m.lh / m.fs).toBeLessThan(1.1);
  expect(m.w).toBeGreaterThanOrEqual(700);
  expect(m.wrap).toContain("balance");
  expect(await f.locator("h2").evaluate((el) => parseFloat(getComputedStyle(el).letterSpacing))).toBeLessThan(0);
  const cap = await f.getByText("Caption").evaluate((el) => parseFloat(getComputedStyle(el).letterSpacing));
  expect(cap).toBeGreaterThan(0);
});

const FOCUS_APP = `
import { useState } from "react";
import { Segmented, Toggle, Card, Sheet } from "aurora/kit";
export default function App() {
  const [v, setV] = useState("a");
  const [on, setOn] = useState(false);
  const [n, setN] = useState(0);
  const [open, setOpen] = useState(false);
  return <div style={{ padding: 24, minHeight: 700, display: "grid", gap: 16, width: 360 }}>
    <Segmented value={v} onChange={setV} options={[{ value: "a", label: "One" }, { value: "b", label: "Two" }]} />
    <Toggle on={on} onChange={setOn} label="Wi-Fi" />
    <Card onPress={() => setN(n + 1)}><div id="card" style={{ padding: 20 }}>Pressed {n}</div></Card>
    <button id="open" onClick={() => setOpen(true)}>Open</button>
    <Sheet open={open} onClose={() => setOpen(false)}><p>Inside</p></Sheet>
  </div>;
}`;

test("keyboard focus is visible on every Fluid control, and a Card presses on pointer-down and by keyboard", async ({ page, request }) => {
  await show(page, request, "fx9", FOCUS_APP);
  const f = frame(page);
  await expect(f.getByRole("radio", { name: "One" })).toBeVisible();
  const ring = () => f.locator(":focus").evaluate((el) => {
    const s = getComputedStyle(el);
    return { visible: el.matches(":focus-visible"), outline: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2, name: el.getAttribute("role") ?? el.tagName };
  });
  await f.locator("body").click({ position: { x: 2, y: 2 } });
  const seen: string[] = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Tab");
    const r = await ring();
    expect(r.visible, r.name).toBe(true);
    expect(r.outline, r.name).toBe(true);
    seen.push(r.name);
  }
  expect(seen).toEqual(["radio", "switch", "button"]);
  await page.keyboard.press("Enter");
  await expect(f.locator("#card")).toHaveText("Pressed 1");
  await page.keyboard.press("Space");
  await expect(f.locator("#card")).toHaveText("Pressed 2");
  // the sheet's grabber is a control too
  await f.locator("#open").focus();
  await page.keyboard.press("Enter");
  const handle = f.locator("[data-kit-sheet-handle]");
  await expect(handle).toBeVisible();
  await handle.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  const h = await ring();
  expect(h.visible && h.outline).toBe(true);
  await page.keyboard.press("Escape");

  // Card: scale drops on pointer-down, before any click
  const card = f.locator("#card");
  const b = (await card.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(300);
  const w = (await card.boundingBox())!.width;
  await page.mouse.up();
  expect(w).toBeLessThan(b.width - 1);
  await expect(card).toHaveText("Pressed 3");
  // material: blurred, not a flat bordered box
  const mat = await card.evaluate((el) => { const p = el.closest("[data-kit-pane]") as HTMLElement; const s = getComputedStyle(p); return { blur: s.backdropFilter, radius: parseFloat(s.borderTopLeftRadius), border: s.borderTopWidth }; });
  expect(mat.blur).toContain("blur");
  expect(mat.radius).toBeGreaterThanOrEqual(20);
  expect(mat.border).toBe("0px");
});

test("the Fluid demo page: an earbuds settings screen from kit parts, light and dark, desktop and phone (sheet open)", async ({ page, request }) => {
  test.setTimeout(90_000);
  const shots = "test-results/elements";
  mkdirSync(shots, { recursive: true });
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 1440, height: 900 });
    // the Fluid palette: one blue accent, violet and mint for the mesh (the reference's stops)
    await show(page, request, `fxd_${scheme}`, FLUID, [], { palette: { accent: "#0071e3", series: ["#0071e3", "#8e5cf7", "#2fbf8f"] } });
    const f = frame(page);
    await expect(f.locator("h1")).toBeVisible();
    await expect.poll(() => shown(f)).toBe("92%");
    await page.waitForTimeout(1200); // the opening stagger settles
    // the dark stage really is dark inside the frame
    expect(await f.locator("html").evaluate((el) => el.classList.contains("dark"))).toBe(scheme === "dark");
    await page.screenshot({ path: `${shots}/fluid-${scheme}-desktop.png` });
    if (scheme === "light") await page.screenshot({ path: `${shots}/fluid-desktop.png` });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await f.getByText("Last seen at Home").scrollIntoViewIfNeeded();
    await f.getByText("Last seen at Home").click();
    await expect(f.locator("[data-kit-sheet]")).toHaveAttribute("data-detent", "0");
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${shots}/fluid-${scheme}-phone.png` });
    if (scheme === "light") await page.screenshot({ path: `${shots}/fluid-phone.png` });
    await page.keyboard.press("Escape");
    await expect(f.locator("[data-kit-sheet]")).toHaveCount(0);
  }
});
