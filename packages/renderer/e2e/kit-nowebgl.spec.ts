import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// Its own file: launch options force a new browser, which Playwright allows only at the top level of a file.
test.use({ launchOptions: { args: ["--disable-webgl", "--disable-3d-apis"] } });

const status = async (request: APIRequestContext, id: string) => (await request.get(`/api/views/${id}/status`)).json();
const frame = (page: Page) => page.frameLocator(`[data-item="d"] iframe`);

test("a kit scene without webgl shows its fallback", async ({ page, request }) => {
  await page.goto("/#kit4");
  await expect(page.locator(".conn.up")).toBeVisible();
  const app = `import { Scene, Metal } from "aurora/kit";\nexport default function App() { return <div style={{ height: 300 }}><Scene><mesh><boxGeometry /><Metal /></mesh></Scene></div>; }`;
  const r = await request.post("/api/views", { data: { view: { v: 2, id: "kit4", title: "Kit", sections: [{ id: "s", layout: "grid", items: [{ id: "d", span: 12, c: { type: "design", framework: "react", height: 400, files: { "App.tsx": app } } }] }] } } });
  expect(r.status(), await r.text()).toBe(200);
  await expect(frame(page).locator("[data-kit-fallback]")).toBeVisible();
  await expect.poll(async () => (await status(request, "kit4")).unverified).toEqual([]);
  expect((await status(request, "kit4")).problems).toEqual([]);
});

test("a neon scene without webgl shows a styled still (dusk sky, banded sun, horizon grid), and NeonText still glows", async ({ page, request }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#neonx");
  await expect(page.locator(".conn.up")).toBeVisible();
  const app = `import { Stage, Scene, Panel, NeonGrid, SynthSun, Neon, LowPoly, Bloom, NeonText } from "aurora/kit";
export default function App() {
  return (
    <Stage scene={<Scene autoRotate={false} shadows={false}><SynthSun /><NeonGrid /><LowPoly><mesh><icosahedronGeometry /><meshStandardMaterial /></mesh></LowPoly><mesh><torusGeometry /><Neon color="#FF2BD6" /></mesh><Bloom /></Scene>}>
      <Panel at="top-left"><NeonText as="h1" color="#FF2BD6">NIGHT DRIVE</NeonText></Panel>
    </Stage>
  );
}`;
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const r = await request.post("/api/views", { data: { view: { v: 2, id: "neonx", title: "Neon", palette: { page: "#0B0221", ink: "#F5E9FF", accent: "#FF2BD6" }, sections: [{ id: "s", layout: "grid", items: [{ id: "d", span: 12, c: { type: "design", framework: "react", display: "page", files: { "App.tsx": app } } }] }] } } });
  expect(r.status(), await r.text()).toBe(200);
  const f = frame(page);
  const still = f.locator('[data-kit-fallback="neon"]');
  await expect(still).toBeVisible();
  await expect(still).not.toContainText("WebGL"); // a picture, not a notice
  await expect(still.locator("svg linearGradient")).not.toHaveCount(0); // sky and sun gradients
  expect(await still.locator("[data-still=gap]").count()).toBeGreaterThanOrEqual(6); // the sun's bands
  expect(await still.locator("[data-still=grid] line").count()).toBeGreaterThanOrEqual(20); // the horizon grid
  const box = (await still.boundingBox())!;
  expect(box.width).toBeGreaterThan(1000);
  expect(box.height).toBeGreaterThan(600);
  await expect(f.locator("h1[data-kit-neon-text]")).toBeVisible();
  expect(await f.locator("h1[data-kit-neon-text]").evaluate((el) => getComputedStyle(el).textShadow)).toMatch(/28px/);
  await page.waitForTimeout(500);
  await page.screenshot({ path: "test-results/elements/neon-nowebgl.png" });
  await expect.poll(async () => (await status(request, "neonx")).unverified).toEqual([]);
  expect((await status(request, "neonx")).problems).toEqual([]);
  expect(errors.filter((e) => !/favicon/.test(e))).toEqual([]);
});
