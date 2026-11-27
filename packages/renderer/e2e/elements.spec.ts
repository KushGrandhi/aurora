import { expect, test, type APIRequestContext, type CDPSession, type Page } from "@playwright/test";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { FONTS_DIR } from "../playwright.config.ts";
import { edgePath } from "../sandbox/kit/paper.tsx";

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

type Capped = { capped: boolean; why: string };

/**
 * Whether the browser itself is capping frames (macOS low-power or battery throttling holds rAF at 30 fps or less),
 * measured on a blank page before any scene is mounted, so a slow scene can never pass for a capped browser:
 * 1 s of rAF gaps with a median of 30 ms or more and almost no spread. Never capped on CI.
 */
async function blankCapped(page: Page): Promise<Capped> {
  if (process.env.CI) return { capped: false, why: "CI: frame gates always apply" };
  await page.goto("about:blank");
  return page.evaluate(async () => {
    const gaps: number[] = [];
    let last = 0;
    const end = performance.now() + 1000;
    await new Promise<void>((res) => { const f = (t: number) => { if (last) gaps.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    gaps.sort((a, b) => a - b);
    const q = (k: number) => gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * k))];
    const median = q(0.5), spread = q(0.9) - q(0.1);
    return { capped: median >= 30 && spread < 3, why: `blank-page rAF median ${median.toFixed(1)} ms, spread ${spread.toFixed(1)} ms` };
  });
}

/**
 * Asserts a frame-time gate. When the blank page showed the browser capping frames, the test is skipped instead
 * (visibly, with the reason and an annotation), not passed. Call it last: a skip ends the test.
 */
function frameGate(cap: Capped, label: string, gate: () => void) {
  if (!cap.capped) return gate();
  console.log(`[${label}] frame-time gate skipped, the browser is capping frames (${cap.why})`);
  test.info().annotations.push({ type: "perf-skipped", description: `${label}: ${cap.why}` });
  test.skip(true, `${label}: the browser is capping frames (${cap.why}), so frame times say nothing about the page`);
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
  const cap = await blankCapped(page);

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
  // grain and boil add little raster and paint over the same page without them
  expect(withFx.raster + withFx.paint).toBeLessThan(plain.raster + plain.paint + 150);
  frameGate(cap, "elements perf 390", () => {
    expect(withFx.p95).toBeLessThan(20);
    expect(withFx.over20).toBeLessThanOrEqual(Math.max(3, plain.over20 + 3));
  });
});

const TALL = EFFECTS.replace('padding: "32px 16px 48px"', 'padding: "32px 16px 48px", minHeight: 6000');
const TALL_PLAIN = PLAIN.replace('padding: "32px 16px 48px"', 'padding: "32px 16px 48px", minHeight: 6000');

// A design card grows with its content up to 2400 px (then it scrolls inside): the tallest card a reader scrolls past.
test("on a tall card the grain canvas covers what the reader sees, not the whole card, and scrolling stays under 20 ms", async ({ page, request }) => {
  test.setTimeout(90_000);
  expect(TALL).toContain("minHeight: 6000");
  const cap = await blankCapped(page);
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
  expect(tall.raster + tall.paint).toBeLessThan(tallPlain.raster + tallPlain.paint + 150);
  frameGate(cap, "elements perf 390 tall", () => {
    expect(tall.p95).toBeLessThan(20);
    expect(tall.over20).toBe(0);
  });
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

// ---- Paper cut-out ------------------------------------------------------------------------------------------------

const PAPER = readFileSync(new URL("./fixtures/elements/paper.tsx", import.meta.url), "utf8");

const PIECES_APP = `
import { Cutout, PaperStack } from "aurora/kit";
export default function App() {
  const box = { width: 240, height: 120 };
  return <div style={{ padding: 40, height: 520, background: "#EFE6D2" }}>
    <PaperStack parallax="pointer">
      <div style={{ display: "flex", gap: 40, flexWrap: "wrap", alignItems: "flex-start" }}>
        <Cutout className="a" color="#E8553D" seed={7} depth={1} style={box}>One</Cutout>
        <Cutout className="b" color="#2E7D6B" seed={7} depth={3} style={box}>Two</Cutout>
        <Cutout className="c" color="#F2B33D" seed={8} depth={2} style={box}>Three</Cutout>
        <Cutout className="d" color="#2B3A67" seed={7} edge="cut" depth={0} style={box}>Four</Cutout>
        <Cutout className="e" color="#FBF7EE" seed={2} edge="deckle" depth={2} style={box}>Five</Cutout>
      </div>
    </PaperStack>
  </div>;
}`;

const edgeD = (f: ReturnType<typeof frame>, cls: string) => f.locator(`.${cls} [data-kit-cutout-edge]`).getAttribute("d");

test("Cutout: a seeded edge path built from its measured size, one fibre texture for the page, and no CSS radius", async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await show(page, request, "pp1", PIECES_APP);
  const f = frame(page);
  await expect(f.locator("[data-kit-cutout]")).toHaveCount(5);
  await expect(f.locator(".a [data-kit-cutout-edge]")).toHaveAttribute("d", /^M/);
  const [a, b, c, d] = [await edgeD(f, "a"), await edgeD(f, "b"), await edgeD(f, "c"), await edgeD(f, "d")];
  expect(a).toBe(edgePath(240, 120, 7, "torn")); // CSS px from the measured 240×120 box, same as the pure function
  expect(b).toBe(a); // same seed, same size: the same tear
  expect(c).not.toBe(a);
  expect(d).toBe(edgePath(240, 120, 7, "cut"));
  // only torn pieces show the pale fibre core
  await expect(f.locator(".a [data-kit-cutout-fringe]")).toHaveCount(1);
  await expect(f.locator(".d [data-kit-cutout-fringe]")).toHaveCount(0);
  await expect(f.locator(".e [data-kit-cutout-fringe]")).toHaveCount(0);
  // one shared fibre pattern, referenced by every piece; no per-piece filters
  await expect(f.locator("pattern#kit-paper-fibre")).toHaveCount(1);
  await expect(f.locator("[data-kit-cutout-fibre]")).toHaveCount(5);
  expect(await f.locator("[data-kit-cutout-fibre]").first().getAttribute("fill")).toBe("url(#kit-paper-fibre)");
  await expect(f.locator("filter, feTurbulence")).toHaveCount(0);
  // the corners come from the path, not border-radius; text is real and clipped by the same path
  const css = await f.locator(".a").evaluate((el) => {
    const body = el.querySelector("[data-kit-cutout-body]") as HTMLElement;
    return { r: getComputedStyle(el).borderTopLeftRadius, br: getComputedStyle(body).borderTopLeftRadius, clip: getComputedStyle(body).clipPath, sel: getComputedStyle(body).userSelect, text: body.textContent };
  });
  expect(css).toMatchObject({ r: "0px", br: "0px", text: "One" });
  expect(css.clip).toMatch(/^path\(/);
  expect(css.sel).not.toBe("none");
});

const shadowOf = (f: ReturnType<typeof frame>, cls: string) => f.locator(`.${cls} [data-kit-cutout-paper]`).evaluate((el) => getComputedStyle(el).filter);
const shadowSize = (filter: string) => {
  // each drop-shadow(colour x y blur): add up offsets and blur
  const parts = [...filter.matchAll(/drop-shadow\(([^()]*\([^()]*\))?\s*([-\d.]+)px\s+([-\d.]+)px\s+([-\d.]+)px/g)];
  return { count: parts.length, total: parts.reduce((s, m) => s + Math.abs(Number(m[2])) + Math.abs(Number(m[3])) + Number(m[4]), 0), maxBlur: Math.max(0, ...parts.map((m) => Number(m[4]))) };
};

test("Cutout: a short two-layer contact shadow that grows with depth, never a big diffuse glow", async ({ page, request }) => {
  await show(page, request, "pp2", PIECES_APP);
  const f = frame(page);
  await expect(f.locator("[data-kit-cutout]")).toHaveCount(5);
  const [d0, d1, d2, d3] = [shadowSize(await shadowOf(f, "d")), shadowSize(await shadowOf(f, "a")), shadowSize(await shadowOf(f, "c")), shadowSize(await shadowOf(f, "b"))];
  expect(d0.count).toBe(0);
  expect(d1.count).toBe(2);
  expect(d3.count).toBe(2);
  expect(d2.total).toBeGreaterThan(d1.total);
  expect(d3.total).toBeGreaterThan(d2.total);
  expect(d3.maxBlur).toBeLessThanOrEqual(12);
  // offset down and to the right
  expect(await shadowOf(f, "b")).toMatch(/drop-shadow\([^)]*\)\s*[1-9][\d.]*px\s+[1-9]/);
});

const shift = (f: ReturnType<typeof frame>, cls: string) => f.locator(`.${cls}`).evaluate((el) => { const m = new DOMMatrix(getComputedStyle(el).translate === "none" ? "" : `translate(${getComputedStyle(el).translate.split(" ").join(",")})`); return Math.round(m.e * 10) / 10; });

test("PaperStack: pointer parallax moves layers by depth on transforms only, and not at all under reduced motion", async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await show(page, request, "pp3", PIECES_APP);
  const f = frame(page);
  await expect(f.locator("[data-kit-cutout]")).toHaveCount(5);
  const before = { d: await edgeD(f, "b"), filter: await shadowOf(f, "b") };
  const box = (await page.locator('[data-item="d"] iframe').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 100);
  await page.mouse.move(box.x + box.width - 10, box.y + 100, { steps: 8 });
  await expect.poll(() => shift(f, "b"), { timeout: 3000 }).toBeLessThan(-12);
  await page.waitForTimeout(900); // the spring settles
  const [s0, s1, s2, s3] = [await shift(f, "d"), await shift(f, "a"), await shift(f, "c"), await shift(f, "b")];
  expect(s0).toBe(0); // the ground stays put
  expect(Math.abs(s3)).toBeLessThanOrEqual(24);
  expect(Math.abs(s3) / Math.abs(s1)).toBeGreaterThan(2.5);
  expect(Math.abs(s3) / Math.abs(s1)).toBeLessThan(3.5);
  expect(Math.abs(s2)).toBeGreaterThan(Math.abs(s1));
  // the shadowed layer only moves: its path and filter are the same as before
  expect(await edgeD(f, "b")).toBe(before.d);
  expect(await shadowOf(f, "b")).toBe(before.filter);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await show(page, request, "pp4", PIECES_APP);
  await expect(f.locator("[data-kit-cutout]")).toHaveCount(5);
  await page.mouse.move(box.x + box.width / 2, box.y + 100);
  await page.mouse.move(box.x + 10, box.y + 100, { steps: 8 });
  await page.waitForTimeout(900);
  expect(await shift(f, "b")).toBe(0);
  expect(await shift(f, "a")).toBe(0);
});

const LABEL_APP = `
import { Cutout } from "aurora/kit";
export default function App() {
  return <div style={{ padding: 16, background: "#EFE6D2" }}>
    <Cutout className="lab" color="#FBF7EE" seed={5} depth={2}>
      <p id="txt" style={{ margin: 0, font: "600 18px/1.35 Georgia, serif" }}>A long label that must wrap inside the paper piece at phone width without ever touching the torn edge of the paper.</p>
    </Cutout>
  </div>;
}`;

test("a long label inside a Cutout wraps at 390 px, keeps clear of the torn edge, and the edge follows the new height", async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await show(page, request, "pp5", LABEL_APP);
  const f = frame(page);
  await expect(f.locator("#txt")).toBeVisible();
  await expect(f.locator(".lab [data-kit-cutout-edge]")).toHaveAttribute("d", /^M/);
  const m = await f.locator(".lab").evaluate((el) => {
    const t = el.querySelector("#txt")!.getBoundingClientRect(), b = el.getBoundingClientRect();
    const svg = el.querySelector("[data-kit-cutout-paper]") as SVGSVGElement;
    const path = el.querySelector("[data-kit-cutout-edge]") as SVGPathElement;
    const bb = path.getBBox();
    return { lines: Math.round(t.height / (18 * 1.35)), inset: Math.min(t.left - b.left, b.right - t.right, t.top - b.top, b.bottom - t.bottom), h: b.height, w: b.width, svgH: svg.getBoundingClientRect().height, pathBottom: bb.y + bb.height, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  expect(m.lines).toBeGreaterThanOrEqual(3);
  expect(m.inset).toBeGreaterThanOrEqual(10); // padding beyond the tear amplitude
  expect(Math.abs(m.svgH - m.h)).toBeLessThanOrEqual(1);
  expect(Math.abs(m.pathBottom - m.h)).toBeLessThanOrEqual(8);
  expect(m.overflow).toBeLessThanOrEqual(0);
});

const PUPPET_APP = `
import { useState } from "react";
import { Cutout, Pin } from "aurora/kit";
export default function App() {
  const [a, setA] = useState(0);
  return <div style={{ padding: 60, height: 420, background: "#EFE6D2" }}>
    <input id="ang" type="range" min={-25} max={25} value={a} onChange={(e) => setA(Number(e.target.value))} />
    <Cutout className="torso" color="#E8553D" seed={3} edge="cut" depth={1} style={{ width: 160, height: 200, marginTop: 20 }}>
      <Pin at={["50%", "20%"]} angle={a}>
        <Cutout className="arm" color="#F2B33D" seed={4} edge="cut" depth={2} style={{ position: "absolute", left: -12, top: -12, width: 24, height: 110 }} />
      </Pin>
    </Cutout>
  </div>;
}`;

const pinAngle = (f: ReturnType<typeof frame>) => f.locator("[data-kit-pin-rotor]").evaluate((el) => { const m = new DOMMatrix(getComputedStyle(el).transform === "none" ? "" : getComputedStyle(el).transform); return Math.round((Math.atan2(m.b, m.a) * 180) / Math.PI * 10) / 10; });

test("Pin: a visible brad at the joint; the limb swings around it in stop-motion steps, and jumps under reduced motion", async ({ page, request }) => {
  await show(page, request, "pp6", PUPPET_APP);
  const f = frame(page);
  await expect(f.locator("[data-kit-brad]")).toBeVisible();
  const geo = await f.locator(".torso").evaluate((el) => {
    const t = el.getBoundingClientRect(), b = el.querySelector("[data-kit-brad]")!.getBoundingClientRect();
    const rotor = el.querySelector("[data-kit-pin-rotor]") as HTMLElement;
    return { bx: b.left + b.width / 2 - t.left, by: b.top + b.height / 2 - t.top, size: b.width, w: t.width, h: t.height, origin: getComputedStyle(rotor).transformOrigin };
  });
  expect(Math.abs(geo.bx - geo.w * 0.5)).toBeLessThanOrEqual(1);
  expect(Math.abs(geo.by - geo.h * 0.2)).toBeLessThanOrEqual(1);
  expect(geo.size).toBeGreaterThanOrEqual(6);
  expect(geo.size).toBeLessThanOrEqual(10);
  expect(geo.origin).toBe("0px 0px");
  // the limb is not clipped by the torso: it hangs below it
  const arm = (await f.locator(".arm").boundingBox())!, torso = (await f.locator(".torso").boundingBox())!;
  expect(arm.y + arm.height).toBeGreaterThan(torso.y + torso.height * 0.2 + 90);

  // swing to 25°: it gets there in a handful of held steps, not a 60 fps glide
  await f.locator("#ang").fill("25");
  const seen = await f.locator("[data-kit-pin-rotor]").evaluate(async (el) => {
    const out: number[] = [];
    const t0 = performance.now();
    while (performance.now() - t0 < 700) {
      const m = new DOMMatrix(getComputedStyle(el).transform === "none" ? "" : getComputedStyle(el).transform);
      out.push(Math.round((Math.atan2(m.b, m.a) * 180) / Math.PI * 10) / 10);
      await new Promise((r) => requestAnimationFrame(r));
    }
    return out;
  });
  const distinct = [...new Set(seen)];
  expect(distinct.length).toBeGreaterThan(2);
  expect(distinct.length).toBeLessThanOrEqual(10);
  expect(seen.length).toBeGreaterThan(distinct.length * 2); // each angle is held for several screen frames
  await expect.poll(() => pinAngle(f)).toBe(25);
  // the brad does not move when the limb swings
  const after = await f.locator("[data-kit-brad]").boundingBox();
  const brad = await f.locator(".torso").evaluate((el) => { const b = el.querySelector("[data-kit-brad]")!.getBoundingClientRect(), t = el.getBoundingClientRect(); return b.left + b.width / 2 - t.left; });
  expect(Math.abs(brad - geo.bx)).toBeLessThanOrEqual(1);
  expect(after).not.toBeNull();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await show(page, request, "pp7", PUPPET_APP);
  await expect(f.locator("[data-kit-brad]")).toBeVisible();
  await f.locator("#ang").fill("-20");
  await page.waitForTimeout(50);
  expect(await pinAngle(f)).toBe(-20);
});

const JITTER_APP = `
import { Cutout } from "aurora/kit";
export default function App() {
  return <div style={{ padding: 40, background: "#EFE6D2" }}><Cutout className="j" color="#2E7D6B" seed={9} depth={1} jitter style={{ width: 200, height: 100 }}>Hand placed</Cutout></div>;
}`;

test("Cutout jitter: re-placed by hand at 12 fps (about half a pixel), and still under reduced motion", async ({ page, request }) => {
  await show(page, request, "pp8", JITTER_APP);
  const f = frame(page);
  await expect(f.locator(".j")).toBeVisible();
  const sample = () => f.locator(".j").evaluate(async (el) => {
    const out = new Set<string>();
    const t0 = performance.now();
    let max = 0;
    while (performance.now() - t0 < 1000) {
      const m = new DOMMatrix(getComputedStyle(el).transform === "none" ? "" : getComputedStyle(el).transform);
      out.add(`${m.e.toFixed(2)},${m.f.toFixed(2)},${m.b.toFixed(4)}`);
      max = Math.max(max, Math.abs(m.e), Math.abs(m.f));
      await new Promise((r) => requestAnimationFrame(r));
    }
    return { distinct: out.size, max };
  });
  const run = await sample();
  expect(run.distinct).toBeGreaterThanOrEqual(8);
  expect(run.distinct).toBeLessThanOrEqual(15);
  expect(run.max).toBeLessThanOrEqual(0.51);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await show(page, request, "pp9", JITTER_APP);
  await expect(f.locator(".j")).toBeVisible();
  const still = await sample();
  expect(still.distinct).toBe(1);
  expect(still.max).toBe(0);
});

const SNAG_APP = `
import { Cutout } from "aurora/kit";
export default function App() {
  return <div style={{ padding: 16, background: "#EFE6D2" }}>
    <Cutout className="narrow" color="#FBF7EE" seed={5} depth={1} style={{ width: 180 }}>See aurorapapercutoutreference0123456789abcd for more.</Cutout>
    <Cutout className="oval" color="#F2B33D" shape="round" seed={6} depth={1} style={{ width: 300, height: 100, marginTop: 24 }}>Sun</Cutout>
    <Cutout className="tilt" color="#2E7D6B" seed={7} depth={1} jitter style={{ width: 160, height: 80, marginTop: 24, transform: "rotate(10deg)" }}>Tilted</Cutout>
  </div>;
}`;

test("Cutout: an unbroken token wraps inside the pad, round pads follow the measured size, and a user transform composes with jitter", async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await show(page, request, "pp10", SNAG_APP);
  const f = frame(page);
  await expect(f.locator(".oval [data-kit-cutout-edge]")).toHaveAttribute("d", /^M/);
  const body = await f.locator(".narrow [data-kit-cutout-body]").evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
  expect(body.sw).toBeLessThanOrEqual(body.cw);
  const pad = await f.locator(".oval [data-kit-cutout-body]").evaluate((el) => { const s = getComputedStyle(el); return { top: parseFloat(s.paddingTop), left: parseFloat(s.paddingLeft) }; });
  expect(pad.top).toBeCloseTo(0.15 * 100 + 6, 0);
  expect(pad.left).toBeCloseTo(0.15 * 300 + 6, 0);
  // the user's rotate(10deg) survives the hand jitter (±0.4°)
  const deg = await f.locator(".tilt").evaluate((el) => { const m = new DOMMatrix(getComputedStyle(el).transform); return (Math.atan2(m.b, m.a) * 180) / Math.PI; });
  expect(deg).toBeGreaterThan(9.5);
  expect(deg).toBeLessThan(10.5);
});

test("the Paper demo page: a layered cut-paper explainer with a pinned puppet, light and dark, desktop and phone", async ({ page, request }) => {
  test.setTimeout(120_000);
  const shots = "test-results/elements";
  mkdirSync(shots, { recursive: true });
  // Stand-in fonts by default, so screenshots match on every machine. With AURORA_E2E_REAL_FONTS=1 the reference fonts
  // (Fraunces, Nunito) come from this machine's font cache for this test only, and are removed again afterwards.
  const copied: string[] = [];
  if (process.env.AURORA_E2E_REAL_FONTS === "1") {
    for (const fam of ["fraunces", "nunito"]) {
      const src = path.join(homedir(), ".aurora", "fonts", fam), dst = path.join(FONTS_DIR, fam);
      if (existsSync(path.join(src, "font.css")) && !existsSync(dst)) { cpSync(src, dst, { recursive: true }); copied.push(dst); }
    }
  }
  try {
  const cap = await blankCapped(page);
  const cdp = await page.context().newCDPSession(page);
  let paperPerf: Run | undefined;
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 1440, height: 900 });
    const palette = scheme === "light"
      ? { page: "#efe6d2", ink: "#2a2522", accent: "#b8402b", series: ["#b8402b", "#2e7d6b", "#2b3a67"] }
      : { page: "#1e2433", ink: "#f4ebdc", accent: "#d9573f", series: ["#d9573f", "#e8a33d", "#6fa8a0", "#3b4c86"] };
    await show(page, request, `ppd_${scheme}`, PAPER, [], { palette, fonts: { display: "Fraunces", body: "Nunito" } });
    const f = frame(page);
    await expect(f.locator("h1")).toBeVisible();
    await expect(f.locator("[data-kit-brad]").first()).toBeVisible();
    expect(await f.locator("html").evaluate((el) => el.classList.contains("dark"))).toBe(scheme === "dark");
    // it reads as stacked paper: many pieces, several depths, and one shared fibre texture
    expect(await f.locator("[data-kit-cutout]").count()).toBeGreaterThanOrEqual(10);
    await expect(f.locator("pattern#kit-paper-fibre")).toHaveCount(1);
    await page.waitForTimeout(1500); // fonts load and the puppet settles
    const box = (await page.locator('[data-item="d"] iframe').boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.7, box.y + 200, { steps: 4 });
    await f.locator("#wave").fill("-22");
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${shots}/paper-${scheme}-desktop.png` });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(900);
    expect(await f.locator("html").evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `${shots}/paper-${scheme}-phone.png` });
    if (scheme === "light") {
      const perf = await scrollTrace(page, cdp);
      console.log(`[paper perf 390] ${JSON.stringify(perf)}`);
      paperPerf = perf;
    }
  }
  frameGate(cap, "paper perf 390", () => expect(paperPerf!.p95).toBeLessThan(20));
  } finally {
    for (const d of copied) rmSync(d, { recursive: true, force: true });
  }
});

// ---- Low-poly neon 3D ---------------------------------------------------------------------------------------------

const NEON = readFileSync(new URL("./fixtures/elements/neon.tsx", import.meta.url), "utf8");
const status = async (request: APIRequestContext, id: string) => (await request.get(`/api/views/${id}/status`)).json();
const pageDesign = (app: string) => ({ ...design(app), display: "page" });
async function showPage(page: Page, request: APIRequestContext, id: string, app: string, view: Record<string, unknown> = {}) {
  await page.goto(`/#${id}`);
  await expect(page.locator(".conn.up")).toBeVisible();
  const r = await request.post("/api/views", { data: { view: { v: 2, id, title: "Neon", sections: [{ id: "s", layout: "grid", items: [{ id: "d", span: 12, c: pageDesign(app) }] }], ...view } } });
  expect(r.status(), await r.text()).toBe(200);
}

const NEON_MIN = `
import { Scene, Stage, Panel, LowPoly, Neon, NeonGrid, Bloom, Toon } from "aurora/kit";
export default function App() {
  return (
    <Stage scene={<Scene camera={[0, 1.6, 9]} target={[0, 1, 0]} autoRotate={false} shadows={false}>
      <NeonGrid />
      <LowPoly><mesh position={[0, 1, 0]}><icosahedronGeometry args={[1, 0]} /><Toon color="#3D1A6E" /></mesh></LowPoly>
      <mesh position={[0, 1, 0]} rotation-x={1.3}><torusGeometry args={[1.5, 0.04, 8, 96]} /><Neon color="#FF2BD6" /></mesh>
      <Bloom />
    </Scene>}>
      <Panel at="top-left"><h2 id="title">Neon</h2></Panel>
    </Stage>
  );
}`;

test("a neon scene (LowPoly mesh, Neon tube, NeonGrid, Bloom) renders a canvas with the composer on and no design warning", async ({ page, request }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await showPage(page, request, "neon1", NEON_MIN);
  const f = frame(page);
  await expect(f.locator("#title")).toBeVisible();
  await expect(f.locator("canvas")).toHaveCount(1);
  await expect(f.locator("canvas")).toHaveAttribute("data-kit-bloom", "composer");
  await expect.poll(async () => (await status(request, "neon1")).unverified).toEqual([]);
  expect((await status(request, "neon1")).problems).toEqual([]);
});

// One neon ring on the dark void, framed so nothing else is in shot; the screenshot is read back in the page.
const RING = (bloom: string) => `
import { Scene, Neon, Bloom } from "aurora/kit";
export default function App() {
  return <div style={{ height: "100vh", background: "#0B0221" }}><Scene camera={[0, 0, 8]} autoRotate={false} shadows={false}>
    <mesh><torusGeometry args={[1.6, 0.03, 8, 128]} /><Neon color="#FF2BD6" /></mesh>${bloom}
  </Scene></div>;
}`;

// How many pixels are lit but not part of the tube's core: the halo the glow spills onto the dark around the tube.
async function glowPixels(page: Page) {
  await page.waitForTimeout(1200);
  const png = (await page.locator('[data-item="d"] iframe').screenshot()).toString("base64");
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let halo = 0, core = 0;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.max(d[i], d[i + 1], d[i + 2]) - 33; // over the #0B0221 ground
      if (v > 200) core++; else if (v > 14) halo++;
    }
    return { halo, core };
  }, png);
}

test("Neon really glows: Bloom spills a soft halo around the tube, the halo fallback glows too, and without Bloom it does not", async ({ page, request }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 900, height: 700 });
  await showPage(page, request, "neon2", RING(""));
  await expect(frame(page).locator("canvas")).toHaveCount(1);
  const none = await glowPixels(page);
  await showPage(page, request, "neon3", RING("<Bloom />"));
  await expect(frame(page).locator("canvas")).toHaveAttribute("data-kit-bloom", "composer");
  const bloom = await glowPixels(page);
  await showPage(page, request, "neon4", RING("<Bloom halo />"));
  await expect(frame(page).locator("canvas")).toHaveAttribute("data-kit-bloom", "halo");
  const halo = await glowPixels(page);
  console.log(`[neon glow] ${JSON.stringify({ none, bloom, halo })}`);
  expect(none.core).toBeGreaterThan(200); // the tube is there and bright
  expect(bloom.halo).toBeGreaterThan(none.halo * 4 + 2000);
  expect(halo.halo).toBeGreaterThan(none.halo * 2 + 1000);
});

const NEON_TEXT = `
import { NeonText } from "aurora/kit";
export default function App() {
  return <div style={{ padding: 32, background: "#0B0221", minHeight: 300 }}><NeonText as="h1" color="#FF2BD6">NIGHT DRIVE</NeonText><p id="body" style={{ color: "#F5E9FF" }}>Body copy stays crisp.</p></div>;
}`;

test("NeonText: a heading glows like a tube (white core plus coloured layers, lightened ink); body text has no glow", async ({ page, request }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await showPage(page, request, "neon5", NEON_TEXT);
  const f = frame(page);
  const h = f.locator("h1[data-kit-neon-text]");
  await expect(h).toHaveText("NIGHT DRIVE");
  const s = await h.evaluate((el) => ({ shadow: getComputedStyle(el).textShadow, color: getComputedStyle(el).color, upper: getComputedStyle(el).letterSpacing }));
  const layers = s.shadow.split(/,(?![^(]*\))/);
  expect(layers.length).toBeGreaterThanOrEqual(4);
  expect(layers[0]).toMatch(/rgb\(255, 255, 255\)/);
  expect(s.shadow).toMatch(/28px/);
  expect(parseFloat(s.upper)).toBeGreaterThan(0); // open tracking for the uppercase tube face
  expect(await f.locator("#body").evaluate((el) => getComputedStyle(el).textShadow)).toBe("none");
});

// The average colour of a centred patch of the design frame, as CIE Lab.
async function patchLab(page: Page, size = 80) {
  await page.waitForTimeout(1200);
  const png = (await page.locator('[data-item="d"] iframe').screenshot()).toString("base64");
  return page.evaluate(async ({ b64, size }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData((img.width - size) >> 1, (img.height - size) >> 1, size, size).data;
    let r = 0, gr = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; gr += d[i + 1]; b += d[i + 2]; }
    const n = d.length / 4;
    const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const [R, G, B] = [r / n, gr / n, b / n].map(lin);
    const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, Y = 0.2126 * R + 0.7152 * G + 0.0722 * B, Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
    const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
  }, { b64: png, size });
}

const METAL_APP = (bloom: string) => `
import { Scene, Metal, Paint, Neon, Bloom } from "aurora/kit";
export default function App() {
  return <div style={{ height: "100vh", background: "#0B0221" }}><Scene camera={[0, 0, 6]} autoRotate={false} shadows={false}>
    <mesh rotation={[0.35, 0.6, 0]}><boxGeometry args={[2.2, 2.2, 2.2]} /><Paint color="--accent" /></mesh>
    <mesh position={[2.6, 0, 0]}><sphereGeometry args={[0.6, 32, 16]} /><Metal tone="steel" /></mesh>
    <mesh position={[0, -2, 0]}><torusGeometry args={[1, 0.03, 8, 64]} /><Neon color="#FF2BD6" /></mesh>${bloom}
  </Scene></div>;
}`;

test("Bloom keeps the renderer's tone mapping: a painted part looks the same with and without it", async ({ page, request }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 900, height: 700 });
  const palette = { palette: { page: "#0B0221", ink: "#F5E9FF", accent: "#FFB000" } };
  await showPage(page, request, "neon7", METAL_APP(""), palette);
  await expect(frame(page).locator("canvas")).toHaveCount(1);
  const plain = await patchLab(page);
  await showPage(page, request, "neon8", METAL_APP("<Bloom />"), palette);
  await expect(frame(page).locator("canvas")).toHaveAttribute("data-kit-bloom", "composer");
  const bloomed = await patchLab(page);
  const dE = Math.hypot(plain[0] - bloomed[0], plain[1] - bloomed[1], plain[2] - bloomed[2]);
  console.log(`[neon tone] ${JSON.stringify({ plain, bloomed, dE })}`);
  expect(plain[0]).toBeGreaterThan(30); // the patch really is the lit paint, not the void
  expect(dE).toBeLessThan(6);
});

test("NeonText on the light stage is a deep tube: its ink reads at 4.5:1 or better on the pale sky", async ({ page, request }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await showPage(page, request, "neon9", `import { NeonText } from "aurora/kit";
export default function App() { return <div style={{ padding: 32 }}><NeonText as="h1" color="#FF2BD6">Night drive</NeonText></div>; }`, { palette: { page: "#F3E8FF", ink: "#1A0B33", accent: "#D0109C" } });
  const h = frame(page).locator("h1[data-kit-neon-text]");
  await expect(h).toBeVisible();
  const ratio = await h.evaluate((el) => {
    // resolve any CSS colour (color-mix, oklab) to sRGB through a canvas
    const rgb = (css: string) => { const c = document.createElement("canvas").getContext("2d")!; c.fillStyle = css; c.fillRect(0, 0, 1, 1); return Array.from(c.getImageData(0, 0, 1, 1).data.slice(0, 3)); };
    const L = (v: number[]) => { const f = (x: number) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(v[0]) + 0.7152 * f(v[1]) + 0.0722 * f(v[2]); };
    const fg = L(rgb(getComputedStyle(el).color)), bg = L(rgb(getComputedStyle(document.documentElement).getPropertyValue("--page").trim()));
    return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
  });
  console.log(`[neon text light] contrast ${ratio.toFixed(2)}:1`);
  expect(ratio).toBeGreaterThanOrEqual(4.5);
});

const TUBE_OVER = `
import { CatmullRomCurve3, Vector3 } from "three";
import { Stage, Scene, Panel, LowPoly, Neon, Toon } from "aurora/kit";
const crest = new CatmullRomCurve3([[-7, 2.6], [-5.5, 4.8], [-4, 3], [-2.5, 4.6], [-1, 2.8], [0.5, 4.4]].map(([x, y]) => new Vector3(x, y, 0)), false, "catmullrom", 0);
export default function App() {
  return (
    <Stage scene={<Scene camera={[0, 1.6, 9]} target={[0, 1, 0]} autoRotate={false} shadows={false}>
      <LowPoly backdrop><mesh position={[4, 0.5, -6]}><icosahedronGeometry args={[1, 0]} /><Toon color="#3D1A6E" /></mesh><mesh><tubeGeometry args={[crest, 120, 0.05, 6, false]} /><Neon color="#00F0FF" /></mesh></LowPoly>
    </Scene>}>
      <Panel at="top-left"><p id="txt" style={{ width: 300 }}>A paragraph of readout text that a neon crest would cut straight through, and it wraps.</p></Panel>
    </Stage>
  );
}`;

test("a neon tube across a panel's text is reported even inside a LowPoly backdrop; scenery alone is not", async ({ page, request }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 1280, height: 800 });
  const warns = async (id: string) => (await status(request, id)).problems.filter((p: { message: string }) => p.message.includes("over the 3D model"));
  await showPage(page, request, "neon10", TUBE_OVER);
  await expect(frame(page).locator("#txt")).toBeVisible();
  await expect.poll(async () => (await warns("neon10")).length, { timeout: 15000 }).toBe(1);
  // the same backdrop without the tube: the faceted scenery alone never counts
  await showPage(page, request, "neon11", TUBE_OVER.replace(/<mesh><tubeGeometry[^]*?<\/mesh>/, ""));
  await expect(frame(page).locator("#txt")).toBeVisible();
  await expect.poll(async () => (await status(request, "neon11")).unverified, { timeout: 15000 }).toEqual([]);
  await page.waitForTimeout(1500);
  expect(await warns("neon11")).toEqual([]);
});

test.describe("at device pixel ratio 2", () => {
  test("the Night Drive demo with Bloom caps its canvas at 1.5x and keeps frames under 20 ms at 1440 px", async ({ page, request }) => {
    test.setTimeout(60_000);
    // deviceScaleFactor does not reach the sandboxed design frame (it runs out of process), so the frame is told
    // directly; r3f reads devicePixelRatio to size the canvas, so the GPU really draws at the capped 1.5x.
    const cap = await blankCapped(page);
    await page.addInitScript(() => Object.defineProperty(window, "devicePixelRatio", { get: () => 2 }));
    await page.emulateMedia({ colorScheme: "dark" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await showPage(page, request, "neon6", NEON, { palette: { page: "#0B0221", ink: "#F5E9FF", accent: "#FF2BD6" } });
    const f = frame(page);
    const c = f.locator("canvas");
    await expect(c).toHaveAttribute("data-kit-bloom", "composer");
    expect(await c.evaluate(() => devicePixelRatio)).toBe(2);
    await expect.poll(() => c.evaluate((el: HTMLCanvasElement) => el.width / el.clientWidth)).toBeLessThanOrEqual(1.51);
    expect(await c.evaluate((el: HTMLCanvasElement) => el.width / el.clientWidth)).toBeGreaterThanOrEqual(1.49);
    await page.waitForTimeout(1000);
    const gaps = await c.evaluate(async () => {
      const out: number[] = [];
      let last = 0;
      const end = performance.now() + 3000;
      await new Promise<void>((res) => { const f = (t: number) => { if (last) out.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
      return out.sort((a, b) => a - b);
    });
    const perf = { median: +gaps[gaps.length >> 1].toFixed(1), p95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), frames: gaps.length };
    console.log(`[neon perf 1440 dpr1.5] ${JSON.stringify(perf)}`);
    test.info().annotations.push({ type: "perf", description: JSON.stringify(perf) });
    frameGate(cap, "neon perf 1440 dpr1.5", () => {
      expect(perf.median).toBeLessThan(20);
      expect(perf.p95).toBeLessThan(20);
    });
    // the performance monitor did not need to drop to the halo (at a capped 30 fps it rightly does; skipped above)
    await expect(c).toHaveAttribute("data-kit-bloom", "composer");
  });
});

test("the Night Drive demo page: a low-poly neon landing, night (desktop and phone) and daylight (desktop)", async ({ page, request }) => {
  test.setTimeout(90_000);
  const shots = "test-results/elements";
  mkdirSync(shots, { recursive: true });
  const palettes = {
    dark: { page: "#0B0221", ink: "#F5E9FF", accent: "#FF2BD6", series: ["#FF2BD6", "#00F0FF", "#FFD319"] },
    light: { page: "#F3E8FF", ink: "#1A0B33", accent: "#D0109C", series: ["#D0109C", "#0093B0", "#7A2BD9"] },
  };
  for (const scheme of ["dark", "light"] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await showPage(page, request, `nd_${scheme}`, NEON, { palette: palettes[scheme] });
    const f = frame(page);
    await expect(f.locator("h1[data-kit-neon-text]")).toHaveText("NIGHT DRIVE");
    // night blooms through the composer; the light stage uses the halo (deep tubes, coloured halo, no white haze)
    await expect(f.locator("canvas")).toHaveAttribute("data-kit-bloom", scheme === "dark" ? "composer" : "halo");
    expect(await f.locator("html").evaluate((el) => el.classList.contains("dark"))).toBe(scheme === "dark");
    await page.waitForTimeout(2200); // the grid draws in, the sun rises and the tubes strike
    await page.screenshot({ path: `${shots}/${scheme === "dark" ? "neon" : "neon-light"}-desktop.png` });
    await expect.poll(async () => (await status(request, `nd_${scheme}`)).unverified).toEqual([]);
    expect((await status(request, `nd_${scheme}`)).problems).toEqual([]);
    if (scheme === "light") continue;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(1200);
    expect(await f.locator("html").evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `${shots}/neon-phone.png` });
  }
});

// ---- Silent film --------------------------------------------------------------------------------------------------

const FILM = readFileSync(new URL("./fixtures/elements/film.tsx", import.meta.url), "utf8");

// A title card in a projected gate, with two solid swatches set in the card's own ink and on its ground: what a fully
// covered glyph pixel and the card around it look like after the tint, the vignette and the flicker.
const FILM_APP = (tint: string) => `
import { Film, TitleCard } from "aurora/kit";
export default function App() {
  return <div style={{ padding: 16, background: "#0A0908" }}>
    <Film tint="${tint}"><TitleCard frame="deco">
      <p id="words">The train left at noon by the station clock. <span id="ink" style={{ display: "inline-block", width: 28, height: 28, background: "currentColor", verticalAlign: "middle" }} /> <span id="ground" style={{ display: "inline-block", width: 28, height: 28, verticalAlign: "middle" }} /></p>
    </TitleCard></Film>
  </div>;
}`;

// The weave wrapper's transform, sampled every animation frame for 2 s: how often it changes and how far it goes.
const weave = (page: Page) => frame(page).locator("[data-kit-film-weave]").evaluate(async (el) => {
  const seen: string[] = [];
  let changes = 0, last = getComputedStyle(el).transform;
  const end = performance.now() + 2000;
  while (performance.now() < end) {
    await new Promise((r) => requestAnimationFrame(r));
    const t = getComputedStyle(el).transform;
    if (t !== last) { changes++; last = t; seen.push(t); }
  }
  const offs = seen.map((t) => { const m = new DOMMatrix(t); return [m.e, m.f]; });
  return { perSecond: changes / 2, last, maxX: Math.max(0, ...offs.map((o) => Math.abs(o[0]))), maxY: Math.max(0, ...offs.map((o) => Math.abs(o[1]))) };
});

test("Film: the whole gate weaves in held steps about 18 times a second through the one grain canvas, and holds still under reduced motion", async ({ page, request }) => {
  await show(page, request, "fm1", FILM_APP("silver"));
  const f = frame(page);
  await expect(f.locator("#words")).toBeVisible();
  // the 4:3 gate rides inside the weave, so the frame moves as one; dust and flicker share Grain's canvas
  await expect(f.locator("[data-kit-film-weave] [data-kit-film-gate] #words")).toHaveCount(1);
  await expect(f.locator("canvas")).toHaveCount(1);
  await expect(f.locator("canvas[data-kit-grain]")).toHaveCount(1);
  await expect(f.locator("feTurbulence")).toHaveCount(0);
  const g = await f.locator("[data-kit-film-gate]").boundingBox();
  expect(g!.width / g!.height).toBeCloseTo(4 / 3, 1);
  const run = await weave(page);
  expect(run.perSecond).toBeGreaterThanOrEqual(14);
  expect(run.perSecond).toBeLessThanOrEqual(20);
  expect(run.maxY).toBeGreaterThan(0.2);
  expect(run.maxY).toBeLessThanOrEqual(5.5); // ±1.5 px, plus the rare 3–4 px jump
  expect(run.maxX).toBeLessThanOrEqual(0.6); // mostly vertical
  const sample = () => f.locator("canvas[data-kit-grain]").evaluate((el: HTMLCanvasElement) => el.toDataURL());
  const a = await sample();
  await expect.poll(sample).not.toBe(a);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await show(page, request, "fm2", FILM_APP("silver"));
  await expect(f.locator("#words")).toBeVisible();
  const still = await weave(page);
  expect(still.perSecond).toBe(0);
  expect(still.last).toBe("none");
  await page.waitForTimeout(300);
  const s1 = await sample();
  await page.waitForTimeout(600);
  expect(await sample()).toBe(s1); // one still frame: vignette and grain stay, no flicker or dust
});

// Mean sRGB of a rect (inset) in a PNG of the design frame.
async function patchMeans(page: Page, png: Buffer, rects: { x: number; y: number; w: number; h: number }[]) {
  return page.evaluate(async ({ b64, rects }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    return rects.map((r) => {
      const d = g.getImageData(Math.round(r.x), Math.round(r.y), Math.round(r.w), Math.round(r.h)).data;
      const s = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; }
      return s.map((v) => v / (d.length / 4));
    });
  }, { b64: png.toString("base64"), rects });
}

for (const tint of ["silver", "cyan"]) {
  test(`Film (${tint}): the exposure flicker never takes title-card text below 4.5:1`, async ({ page, request }) => {
    await show(page, request, `fm3${tint}`, FILM_APP(tint));
    const f = frame(page);
    await expect(f.locator("#ink")).toBeVisible();
    await page.waitForTimeout(900); // past the fade-up from black
    const canvas = f.locator("canvas[data-kit-grain]");
    // 1. the picture without the projector overlay (tint included): the card's ink and ground, inset clear of the weave
    const inset = (b: { x: number; y: number; width: number; height: number }) => ({ x: b.x + 8, y: b.y + 8, w: b.width - 16, h: b.height - 16 });
    const rects = await f.locator("#words").evaluate(() => ["ink", "ground"].map((id) => { const r = document.getElementById(id)!.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));
    await canvas.evaluate((c: HTMLCanvasElement) => { c.style.visibility = "hidden"; });
    await page.waitForTimeout(150);
    const shot = await page.locator('[data-item="d"] iframe').screenshot();
    const [ink, ground] = await patchMeans(page, shot, rects.map(inset));
    await canvas.evaluate((c: HTMLCanvasElement) => { c.style.visibility = ""; });
    // 2. every projector frame for 4 s, read straight from the canvas over the same patches and composited onto them
    const run = await canvas.evaluate(async (c: HTMLCanvasElement, { rects, ink, ground }) => {
      const g = c.getContext("2d")!;
      const lum = (v: number[]) => { const f = (x: number) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(v[0]) + 0.7152 * f(v[1]) + 0.0722 * f(v[2]); };
      const film = document.querySelector("[data-kit-film]") as HTMLElement;
      const over = (r: { x: number; y: number; w: number; h: number }, under: number[]) => {
        const s = c.width / c.clientWidth, top = new DOMMatrix(getComputedStyle(c).transform).f;
        const d = g.getImageData(Math.round(r.x * s), Math.round((r.y - top) * s), Math.max(1, Math.round(r.w * s)), Math.max(1, Math.round(r.h * s))).data;
        const out = [0, 0, 0];
        for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; for (let k = 0; k < 3; k++) out[k] += d[i + k] * a + under[k] * (1 - a); }
        return out.map((v) => v / (d.length / 4));
      };
      let min = Infinity, worst = Infinity, frames = 0, lowest = 1, last = "";
      const end = performance.now() + 4000;
      while (performance.now() < end) {
        await new Promise((r) => requestAnimationFrame(r));
        const e = film.dataset.kitFilmExposure ?? "";
        if (e === last) continue;
        last = e; frames++;
        lowest = Math.min(lowest, Number(e));
        const ci = over(rects[0], ink), cg = over(rects[1], ground);
        const cr = (x: number[], y: number[]) => { const a = lum(x), b = lum(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
        min = Math.min(min, cr(ci, cg));
        // the rare one-frame dip may not come round in 4 s: take this frame down to the floor (0.88) as well
        const k = Number(e) <= 1 ? 0.88 / Number(e) : 0;
        if (k) worst = Math.min(worst, cr(ci.map((v) => v * k), cg.map((v) => v * k)));
      }
      return { min, worst, frames, lowest };
    }, { rects: rects.map(inset), ink, ground });
    console.log(`[film contrast ${tint}] ${JSON.stringify({ ink: ink.map(Math.round), ground: ground.map(Math.round), ...run })}`);
    expect(run.frames).toBeGreaterThanOrEqual(40); // stepped at 18 fps
    expect(run.lowest).toBeLessThan(0.97); // the flicker really ran
    expect(run.lowest).toBeGreaterThanOrEqual(0.88);
    expect(run.min).toBeGreaterThanOrEqual(4.5);
    expect(run.worst).toBeGreaterThanOrEqual(4.5);
  });
}

const IRIS_APP = (instantly = "") => `
import { useState } from "react";
import { Iris } from "aurora/kit";
export default function App() {
  const [open, setOpen] = useState(true);
  return <div style={{ padding: 16 }}>
    <button id="b" onClick={() => setOpen(!open)}>toggle</button>${instantly}
    <Iris open={open} at={["30%", "40%"]}><div id="scene" style={{ height: 300, background: "#bbb" }}><a id="link" href="#x">a link in the scene</a></div></Iris>
  </div>;
}`;

// Click the toggle from inside the frame and record the iris clip on every animation frame for 1.6 s.
const irisRun = (page: Page) => frame(page).locator("#b").evaluate(async (btn: HTMLButtonElement) => {
  const clip = document.querySelector("[data-kit-iris-clip]") as HTMLElement;
  const out: string[] = [];
  btn.click();
  const end = performance.now() + 1600;
  while (performance.now() < end) {
    await new Promise((r) => requestAnimationFrame(r));
    const c = getComputedStyle(clip).clipPath;
    if (out[out.length - 1] !== c) out.push(c);
  }
  return out;
});
const parseIris = (c: string) => { const m = c.match(/circle\(([\d.]+)px at (.+)\)/); return m ? { r: Number(m[1]), at: m[2] } : { r: NaN, at: c }; };

test("Iris closes and opens along the same path, stepped, with the scene inert while shut; instant under reduced motion", async ({ page, request }) => {
  await show(page, request, "fm4", IRIS_APP());
  const f = frame(page);
  await expect(f.locator("#link")).toBeVisible();
  expect(await f.locator("[data-kit-iris-clip]").evaluate((el) => getComputedStyle(el).clipPath)).toBe("none"); // open: unclipped
  const closing = (await irisRun(page)).map(parseIris).filter((p) => !Number.isNaN(p.r));
  await expect(f.locator("[data-kit-iris-clip]")).toHaveAttribute("inert", "");
  await expect(f.locator("[data-kit-iris-clip]")).toHaveAttribute("aria-hidden", "true");
  const opening = (await irisRun(page)).map(parseIris).filter((p) => !Number.isNaN(p.r));
  await expect(f.locator("[data-kit-iris-clip]")).not.toHaveAttribute("inert", "");
  expect(await f.locator("[data-kit-iris-clip]").evaluate((el) => getComputedStyle(el).clipPath)).toBe("none");
  await f.locator("#link").focus();
  await expect(f.locator("#link")).toBeFocused();
  const rc = closing.map((p) => p.r), ro = opening.map((p) => p.r);
  console.log(`[iris] closing ${rc.length} steps, opening ${ro.length} steps`);
  // stepped at 18 fps over about a second: a dozen or more held radii each way, none of them gliding
  expect(rc.length).toBeGreaterThanOrEqual(10);
  expect(ro.length).toBeGreaterThanOrEqual(10);
  expect(rc.length).toBeLessThanOrEqual(24);
  for (let i = 1; i < rc.length; i++) expect(rc[i]).toBeLessThanOrEqual(rc[i - 1]);
  for (let i = 1; i < ro.length; i++) expect(ro[i]).toBeGreaterThanOrEqual(ro[i - 1]);
  expect(Math.min(...rc)).toBe(0);
  // the same centre both ways, and every radius on the way in is one on the way out
  expect(new Set([...closing, ...opening].map((p) => p.at)).size).toBe(1);
  expect(closing[0].at).toMatch(/30%.*40%/);
  for (const r of ro) expect(Math.min(...rc.map((x) => Math.abs(x - r)))).toBeLessThanOrEqual(0.5);
  for (const r of rc) expect(Math.min(...ro.map((x) => Math.abs(x - r)))).toBeLessThanOrEqual(0.5);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await show(page, request, "fm5", IRIS_APP());
  await expect(f.locator("#link")).toBeVisible();
  const instant = (await irisRun(page)).map(parseIris).filter((p) => !Number.isNaN(p.r) && p.r > 0);
  expect(instant).toEqual([]); // straight to shut: no circle in between
  await expect(f.locator("[data-kit-iris-clip]")).toHaveAttribute("inert", "");
});

// Film + a page Grain: the gate must not stack two grains (0.07 + 0.08 reads as video static).
const GRAINY = (grain: string, film = true) => `
import { Film, Grain } from "aurora/kit";
export default function App() {
  const pic = <div data-pic="" style={{ aspectRatio: "4 / 3", background: "#808080" }} />;
  return <div style={{ padding: 16, background: "#0A0908" }}>${grain}
    ${film ? "<Film>{pic}</Film>" : '<div style={{ padding: 20 }}>{pic}</div>'}
  </div>;
}`;

// Spread (std dev of luminance) of the canvas composited over mid-grey in a patch at the gate's centre, median of 7 frames.
const gateGrain = (page: Page) => frame(page).locator("[data-pic]").evaluate(async (gate) => {
  const c = document.querySelector("canvas[data-kit-grain]") as HTMLCanvasElement, g = c.getContext("2d")!;
  const out: number[] = [];
  for (let k = 0; k < 7; k++) {
    await new Promise((r) => setTimeout(r, 70));
    const b = gate.getBoundingClientRect(), s = c.width / c.clientWidth, top = new DOMMatrix(getComputedStyle(c).transform).f;
    const d = g.getImageData(Math.round((b.left + b.width / 2 - 40) * s), Math.round((b.top + b.height / 2 - 40 - top) * s), 80, 80).data;
    const L: number[] = [];
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; L.push((0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) * a + 128 * (1 - a)); }
    const m = L.reduce((x, y) => x + y, 0) / L.length;
    out.push(Math.sqrt(L.reduce((x, y) => x + (y - m) ** 2, 0) / L.length));
  }
  return out.sort((a, b) => a - b)[3];
});

test("Film leaves the grain to a page Grain: the gate never carries both", async ({ page, request }) => {
  await show(page, request, "fm7", GRAINY(""));
  const f = frame(page);
  await expect(f.locator("[data-kit-film]")).toHaveAttribute("data-kit-film-grain", "own");
  await page.waitForTimeout(900);
  const alone = await gateGrain(page);
  await show(page, request, "fm8", GRAINY('<Grain opacity={0.08} tone="mono" />'));
  await expect(f.locator("[data-kit-film]")).toHaveAttribute("data-kit-film-grain", "page");
  await expect(f.locator("canvas")).toHaveCount(1);
  await page.waitForTimeout(900);
  const both = await gateGrain(page);
  // the same page Grain with no Film: what the gate should carry when both are there
  await show(page, request, "fm8b", GRAINY('<Grain opacity={0.08} tone="mono" />', false));
  await expect(f.locator("canvas[data-kit-grain]")).toHaveCount(1);
  await page.waitForTimeout(900);
  const pageOnly = await gateGrain(page);
  console.log(`[film grain] Film alone ${alone.toFixed(2)}, page Grain alone ${pageOnly.toFixed(2)}, Film + page Grain ${both.toFixed(2)}`);
  expect(alone).toBeGreaterThan(0.5); // Film alone really has grain
  // only the page Grain's, not Film's on top of it (stacked would be about the root-sum-square of the two)
  expect(both).toBeLessThanOrEqual(pageOnly * 1.1 + 0.2);
});

test("Iris: a closing scene is out of the tab order at once, not only when shut", async ({ page, request }) => {
  await show(page, request, "fm9", IRIS_APP());
  const f = frame(page);
  await expect(f.locator("#link")).toBeVisible();
  await f.locator("#b").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(f.locator("[data-kit-iris]")).toHaveAttribute("data-kit-iris", "moving");
  expect(await f.locator("#link").evaluate((el) => document.activeElement === el)).toBe(false);
  await expect(f.locator("[data-kit-iris-clip]")).toHaveAttribute("aria-hidden", "true");
});

const LONG_CARD = `
import { Film, TitleCard } from "aurora/kit";
export default function App() {
  return <div style={{ padding: 16, background: "#0A0908" }}>
    <Film><TitleCard frame="ornate"><p id="txt">By eighteen eighty-three the railways had agreed on standard time, and every Stationmaster’s clock struck noon together.</p></TitleCard></Film>
  </div>;
}`;

test("a long TitleCard wraps at 390 px inside its frame, and the gate grows rather than clipping it", async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await show(page, request, "fm6", LONG_CARD);
  const f = frame(page);
  await expect(f.locator("#txt")).toBeVisible();
  await expect(f.locator("[data-kit-tc-rule=inner]")).toHaveCount(1);
  await page.waitForTimeout(300);
  const m = await f.locator("#txt").evaluate((el) => {
    const t = el.getBoundingClientRect();
    const gate = document.querySelector("[data-kit-film-gate]")!.getBoundingClientRect();
    const rule = document.querySelector("[data-kit-tc-rule=inner]") as SVGGraphicsElement;
    const r = rule.getBoundingClientRect();
    const lh = parseFloat(getComputedStyle(el).lineHeight);
    return { lines: Math.round(t.height / lh), inside: Math.min(t.left - r.left, r.right - t.right, t.top - r.top, r.bottom - t.bottom), gateBottom: gate.bottom, ruleBottom: r.bottom, ratio: gate.width / gate.height, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, sw: el.scrollWidth - el.clientWidth };
  });
  expect(m.lines).toBeGreaterThanOrEqual(4);
  expect(m.inside).toBeGreaterThanOrEqual(8); // clear of the inner hairline on every side
  expect(m.ruleBottom).toBeLessThanOrEqual(m.gateBottom); // the frame is all inside the gate
  expect(m.ratio).toBeLessThanOrEqual(4 / 3 + 0.01); // at least 4:3 tall, taller when the words need it
  expect(m.overflow).toBeLessThanOrEqual(0);
  expect(m.sw).toBeLessThanOrEqual(0);
});

test("the Silent Film demo page: a projected explainer with intertitles and an iris cut, desktop, phone, reduced motion and the programme-print stage", async ({ page, request }) => {
  test.setTimeout(120_000);
  const shots = "test-results/elements";
  mkdirSync(shots, { recursive: true });
  const cap = await blankCapped(page);
  const palettes = {
    dark: { page: "#0A0908", ink: "#ECE6D6", accent: "#D9A441" },
    light: { page: "#EDE3CC", ink: "#1B1712", accent: "#6B5A3E" },
  };
  const fonts = { display: "Cinzel", body: "Old Standard TT" };
  let perf: Run | undefined;
  for (const scheme of ["dark", "light"] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await show(page, request, `film_${scheme}`, FILM, [], { palette: palettes[scheme], fonts });
    const f = frame(page);
    await expect(f.locator("h1")).toBeVisible();
    await expect(f.locator("[data-kit-film]").first()).toBeVisible();
    expect(await f.locator("[data-kit-title-card]").count()).toBeGreaterThanOrEqual(2);
    await expect(f.locator("canvas")).toHaveCount(1);
    await page.waitForTimeout(1500);
    // the iris cut between the two scenes, driven by the projectionist's button
    await f.locator("#next-scene").click();
    await page.waitForTimeout(2600);
    await expect(f.locator("[data-scene=after]")).toBeVisible();
    if (scheme === "dark") {
      // the iris itself, open on the railway, then caught halfway back to the two towns
      await f.locator("[data-kit-iris]").evaluate((el) => el.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${shots}/film-iris.png` });
      await f.locator("#next-scene").click();
      await page.waitForTimeout(450);
      await page.screenshot({ path: `${shots}/film-iris-mid.png` });
      await page.waitForTimeout(2600);
      await f.locator("#next-scene").click();
      await page.waitForTimeout(2600);
      await expect(f.locator("[data-scene=after]")).toBeVisible();
    }
    await f.locator("html").evaluate(() => scrollTo(0, 0));
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${shots}/${scheme === "dark" ? "film-desktop" : "film-light"}.png` });
    if (scheme === "light") continue;
    await expect.poll(async () => (await status(request, `film_${scheme}`)).unverified).toEqual([]);
    // offline, the period faces stand in as Newsreader (a font warning); nothing else is reported
    expect((await status(request, `film_${scheme}`)).problems.filter((p: { message: string }) => !/^font /.test(p.message))).toEqual([]);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(900);
    await f.locator("html").evaluate(() => scrollTo(0, 0));
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(400);
    expect(await f.locator("html").evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `${shots}/film-phone.png` });
    const cdp = await page.context().newCDPSession(page);
    perf = await scrollTrace(page, cdp);
    console.log(`[film perf 390] ${JSON.stringify(perf)}`);
    test.info().annotations.push({ type: "perf", description: JSON.stringify(perf) });
  }
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await show(page, request, "film_reduced", FILM, [], { palette: palettes.dark, fonts });
  await expect(frame(page).locator("h1")).toBeVisible();
  await page.waitForTimeout(1200);
  expect(await frame(page).locator("[data-kit-film-weave]").first().evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  await page.screenshot({ path: `${shots}/film-reduced.png` });
  frameGate(cap, "film perf 390", () => expect(perf!.p95).toBeLessThan(20));
});
