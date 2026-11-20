import { expect, test } from "@playwright/test";
// The server package exports only its entry point, so the recipe helpers come in by relative path (as examples.spec reads the skill's files).
import { recipes } from "../../server/src/recipes/load.ts";
import { buildStarterView, formsWithSkeleton } from "../../server/src/recipes/start.ts";

// Every look's starter filled with every form's skeleton draws on a real screen with no error and no design warning.

type Problem = { severity: string; message: string };
const all = recipes();
const looks = all.filter((r) => r.axis === "look" && r.files["view.json"] && r.files["App.tsx"]).map((r) => r.name);
const forms = formsWithSkeleton(all);

test("there are three starters and five skeletons", () => {
  expect(looks.sort()).toEqual(["blueprint", "editorial-paper", "seismograph"]);
  expect(forms.sort()).toEqual(["explainer", "landing", "monitor", "story", "what-if"]);
});

for (const look of looks) for (const form of forms) {
  test(`the ${look} starter with the ${form} skeleton renders clean`, async ({ page, request }) => {
    test.setTimeout(60_000);
    const viewId = `st_${look}_${form}`.replace(/-/g, "_");
    const built = buildStarterView(all, { viewId, title: `${look} × ${form}`, summary: "A starter, as it comes.", look, form });
    if ("error" in built) throw new Error(built.error);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/#${viewId}`);
    await expect(page.locator(".conn.up")).toBeVisible();
    const r = await request.post("/api/views", { data: { view: built.view } });
    expect(r.status(), await r.text()).toBe(200);
    // scroll through it, so every part draws and the design runs its checks
    await expect(page.locator('[data-item="page"] iframe')).toBeVisible();
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 700) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(150); }
    const status = async () => (await request.get(`/api/views/${viewId}/status`)).json();
    await expect.poll(async () => (await status()).unverified, { timeout: 20_000 }).toEqual([]);
    await page.waitForTimeout(3000); // late warnings (contrast, overflow) land after the first render
    const bad = ((await status()).problems as Problem[]).filter((p) => p.severity === "error" || /^design:/.test(p.message));
    expect(bad).toEqual([]);
  });
}
