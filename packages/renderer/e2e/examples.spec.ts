import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";

// The skill's reference stories draw on a real screen with no problems at all: they are what models copy.

for (const dir of ["data-story", "cinematic", "blueprint", "tool", "monitor", "inspector", "ranking", "quakes", "fieldguide", "dial", "water"]) {
  test(`the ${dir} example draws with no errors and no warnings`, async ({ page, request }) => {
    test.setTimeout(60_000);
    const view = JSON.parse(readFileSync(new URL(`../../server/src/skill/examples/${dir}/view.json`, import.meta.url), "utf8"));
    view.id = `ex_${dir.replace("-", "_")}`;
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/#${view.id}`);
    await expect(page.locator(".conn.up")).toBeVisible();
    const r = await request.post("/api/views", { data: { view } });
    expect(r.status(), await r.text()).toBe(200);
    // scroll through it, so every item draws and every design runs its checks
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 700) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(150); }
    // (tests never fetch fonts, so a Google family shows as a stand-in with a warning: that one is expected here)
    const real = async () => ((await (await request.get(`/api/views/${view.id}/status`)).json()).problems as { message: string }[]).filter((p) => !/fetching fonts is turned off/.test(p.message));
    await expect.poll(real, { timeout: 20_000 }).toEqual([]);
  });
}

// The element gallery: every style part in aurora/kit live on one page. It draws with no problem on both stages, at
// desktop and phone widths, and each chapter is saved for a look: test-results/gallery/chapter-{name}-{size}-{stage}.png
// (its opening), then -2, -3… a screen at a time, and neon-bench-{part}-{stage}.png for each 3D neon part on its own.
const GALLERY = JSON.parse(readFileSync(new URL("../../server/src/skill/examples/elements/view.json", import.meta.url), "utf8"));
const CHAPTERS = ["fluid", "paper", "neon", "film", "effects"];
const SIZES = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } } as const;
const gallery = (page: Page) => page.frameLocator('[data-item="gallery"] iframe');
const problems = async (request: APIRequestContext, id: string) => (await (await request.get(`/api/views/${id}/status`)).json()).problems as { message: string }[];

async function showGallery(page: Page, request: APIRequestContext, id: string, scheme: "light" | "dark", vp: { width: number; height: number }) {
  await page.emulateMedia({ colorScheme: scheme });
  await page.setViewportSize(vp);
  await page.goto(`/#${id}`);
  await expect(page.locator(".conn.up")).toBeVisible();
  const r = await request.post("/api/views", { data: { view: { ...GALLERY, id } } });
  expect(r.status(), await r.text()).toBe(200);
  await expect(gallery(page).locator("h1")).toHaveText("Five looks. Every part, live.");
  expect(await gallery(page).locator("html").evaluate((el) => el.classList.contains("dark"))).toBe(scheme === "dark");
  await expect.poll(() => problems(request, id), { timeout: 20_000 }).toEqual([]);
}

for (const scheme of ["light", "dark"] as const) {
  for (const [size, vp] of Object.entries(SIZES)) {
    test(`the element gallery draws every chapter with no errors and no warnings (${scheme}, ${size})`, async ({ page, request }) => {
      test.setTimeout(240_000);
      const id = `ex_elements_${scheme}_${size}`;
      const shots = "test-results/gallery";
      mkdirSync(shots, { recursive: true });
      await showGallery(page, request, id, scheme, vp);
      const f = gallery(page);
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${shots}/hero-${size}-${scheme}.png` });
      for (const ch of CHAPTERS) {
        // the chapter's opening, then the rest of it a screen at a time (-2, -3…)
        const { top, height } = await f.locator(`#${ch}`).evaluate((el) => { el.scrollIntoView({ block: "start" }); return { top: scrollY, height: (el as HTMLElement).offsetHeight }; });
        for (let k = 1, y = top; y < top + height - 120; k++, y += vp.height - 120) {
          await f.locator("html").evaluate((_, to) => scrollTo(0, to), y);
          await page.waitForTimeout(ch === "neon" ? 2000 : 700);
          await page.screenshot({ path: `${shots}/chapter-${ch}-${size}-${scheme}${k > 1 ? `-${k}` : ""}.png` });
        }
      }
      if (size === "desktop") {
        // each 3D neon part on the bench by itself
        for (const part of ["SynthSun", "NeonGrid", "Neon", "Bloom", "Toon", "LowPoly"]) {
          await f.locator(`[data-specimen="${part}"] button`).click();
          await page.waitForTimeout(1500);
          await f.locator("[data-bench]").screenshot({ path: `${shots}/neon-bench-${part}-${scheme}.png` });
        }
      }
      expect(await f.locator("html").evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
      // every chapter has been on screen (3D scenes and grain included): still nothing reported
      expect(await problems(request, id)).toEqual([]);
    });
  }
}

test("the element gallery's stage switch flips the whole page and every chapter's switch agrees", async ({ page, request }) => {
  test.setTimeout(60_000);
  await showGallery(page, request, "ex_elements_switch", "light", SIZES.desktop);
  const f = gallery(page);
  const dark = () => f.locator("html").evaluate((el) => el.classList.contains("dark"));
  await f.locator("nav [role=radio]", { hasText: "Dark" }).click();
  expect(await dark()).toBe(true);
  // every chapter's switch is the same switch
  await expect(f.locator("#paper [role=radio][aria-checked=true]")).toHaveText("Dark");
  await f.locator("#film [role=radio]", { hasText: "Light" }).click();
  expect(await dark()).toBe(false);
  await expect(f.locator("nav [role=radio][aria-checked=true]")).toHaveText("Light");
  await page.waitForTimeout(800);
  expect(await problems(request, "ex_elements_switch")).toEqual([]);
});

test("under reduced motion the gallery's neon scenes hold still: two frames a second apart are the same", async ({ page, request }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await showGallery(page, request, "ex_elements_still", "dark", SIZES.desktop);
  const f = gallery(page);
  // the scenes mount only near the screen: bring the chapter up first
  await f.locator("#neon").evaluate((el) => el.scrollIntoView({ block: "start" }));
  for (const at of ["#neon [data-kit-stage]", "[data-bench]"]) {
    await f.locator(at).evaluate((el) => el.scrollIntoView({ block: "center" }));
    for (const part of at === "[data-bench]" ? ["Toon", "LowPoly"] : [""]) {
      if (part) await f.locator(`[data-specimen="${part}"] button`).click();
      const canvas = f.locator(`${at} canvas`).first();
      await expect(canvas).toBeVisible();
      await page.waitForTimeout(2500); // entrances settle
      const a = await canvas.screenshot();
      await page.waitForTimeout(1000);
      const b = await canvas.screenshot();
      expect(b.equals(a), `${at} ${part}`).toBe(true);
    }
  }
  expect(await problems(request, "ex_elements_still")).toEqual([]);
});
