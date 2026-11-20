import { expect, test } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createAuroraMcpServer } from "../src/mcp.ts";

type Call = { method: string; url: string; body?: unknown };

function fakeFetch(reply: (c: Call) => { status?: number; body: unknown }) {
  const calls: Call[] = [];
  const f = (async (url: string, init?: RequestInit) => {
    const c: Call = { method: init?.method ?? "GET", url, body: init?.body ? JSON.parse(String(init.body)) : undefined };
    calls.push(c);
    const r = reply(c);
    return new Response(JSON.stringify(r.body), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  return { f, calls };
}

async function connect(reply: Parameters<typeof fakeFetch>[0], extra: { hosted?: boolean } = {}) {
  const { f, calls } = fakeFetch(reply);
  const server = createAuroraMcpServer({ baseUrl: "http://localhost:9", fetch: f, cwd: "/work/proj", ...extra });
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "t", version: "1" });
  await Promise.all([server.connect(a), client.connect(b)]);
  return { client, calls };
}

const view = { v: 2, id: "demo", title: "Demo", sections: [{ id: "main", layout: "grid", items: [{ id: "a", c: { type: "text", md: "hi" } }] }] };

test("lists the eleven tools", async () => {
  const { client } = await connect(() => ({ body: {} }));
  const { tools } = await client.listTools();
  expect(tools.map((t) => t.name).sort()).toEqual(["aurora_guide", "compose", "events", "look", "patch", "profile", "render", "start", "status", "variants", "version"]);
  for (const t of tools) expect(t.description!.length).toBeGreaterThan(20);
});

test("render tool posts the view and returns the result", async () => {
  const { client, calls } = await connect((c) => ({ body: c.url.endsWith("/api/views") ? { viewId: "demo", version: 1, url: "http://localhost:9/#demo", problems: [] } : {} }));
  const r = await client.callTool({ name: "render", arguments: { view } });
  expect(r.isError).toBeFalsy();
  const post = calls.find((c) => c.url === "http://localhost:9/api/views")!;
  expect(post.method).toBe("POST");
  expect(post.body).toEqual({ view });
  expect(JSON.parse((r.content as { text: string }[])[0].text)).toMatchObject({ viewId: "demo", version: 1 });
});

test("patch, status and version map to their routes", async () => {
  const { client, calls } = await connect(() => ({ body: { ok: true } }));
  await client.callTool({ name: "patch", arguments: { viewId: "demo", ops: [{ op: "set", title: "X" }], baseVersion: 1 } });
  await client.callTool({ name: "status", arguments: { viewId: "demo" } });
  await client.callTool({ name: "version", arguments: { viewId: "demo", action: "history" } });
  await client.callTool({ name: "version", arguments: { viewId: "demo", action: "pick", version: 1 } });
  await client.callTool({ name: "version", arguments: { viewId: "demo", action: "revertItem", version: 1, itemId: "a" } });
  const seen = calls.filter((c) => !c.url.endsWith("/api/watch")).map((c) => `${c.method} ${c.url.replace("http://localhost:9", "")}`);
  expect(seen).toEqual(["POST /api/views/demo/patch", "GET /api/views/demo/status", "GET /api/views/demo/history", "POST /api/views/demo/pick", "POST /api/views/demo/revert"]);
  expect(calls.find((c) => c.url.endsWith("/revert"))!.body).toEqual({ itemId: "a", version: 1 });
});

test("http error becomes an error result", async () => {
  const { client } = await connect(() => ({ status: 400, body: { error: "invalid view: sections: required" } }));
  const r = await client.callTool({ name: "render", arguments: { view } });
  expect(r.isError).toBe(true);
  expect((r.content as { text: string }[])[0].text).toContain("sections: required");
});

test("registers cwd for watching on start", async () => {
  const { calls } = await connect(() => ({ body: { watching: ["/work/proj"] } }));
  await new Promise((r) => setTimeout(r, 10));
  const w = calls.find((c) => c.url.endsWith("/api/watch"));
  expect(w).toMatchObject({ method: "POST", body: { dir: "/work/proj" } });
});

test("hosted: no watch call (the server's disk is not the caller's)", async () => {
  const { calls } = await connect(() => ({ body: {} }), { hosted: true });
  await new Promise((r) => setTimeout(r, 10));
  expect(calls.find((c) => c.url.endsWith("/api/watch"))).toBeUndefined();
});

test("look returns each picture as an image the model sees, with its caption", async () => {
  const { mkdtempSync, writeFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const file = `${mkdtempSync(`${tmpdir()}/look-`)}/desktop-00.jpg`;
  writeFileSync(file, Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
  const { client, calls } = await connect(() => ({ body: { viewId: "demo", version: 3, shots: [{ size: "desktop", file, caption: "desktop 1440×900, 0–19% of the page" }] } }));
  const r = await client.callTool({ name: "look", arguments: { viewId: "demo", sizes: ["desktop", "phone"] } });
  expect(calls.find((c) => c.url.endsWith("/look"))).toMatchObject({ method: "POST", url: "http://localhost:9/api/views/demo/look", body: { sizes: ["desktop", "phone"] } });
  const content = r.content as { type: string; text?: string; data?: string; mimeType?: string }[];
  expect(content.map((c) => c.type)).toEqual(["text", "text", "image"]);
  expect(content[1].text).toContain("0–19%");
  expect(content[2]).toMatchObject({ mimeType: "image/jpeg", data: Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString("base64") });
});

const text = (r: unknown) => ((r as { content: unknown }).content as { text: string }[]).map((c) => c.text).join("\n");

test("server instructions lead with recipes: need and start in the first two sentences, build your own last", async () => {
  const { client } = await connect(() => ({ body: {} }));
  const ins = client.getInstructions()!;
  const firstTwo = ins.split(/(?<=\.)\s+/).slice(0, 2).join(" ");
  expect(firstTwo).toContain('aurora_guide({"need"');
  expect(firstTwo).toContain("start");
  expect(ins.trim().split("\n").at(-1)).toContain("build your own");
  const render = (await client.listTools()).tools.find((t) => t.name === "render")!;
  expect(render.description!.split(/(?<=\.)\s+/)[0]).toContain('aurora_guide({"need"');
});

test("aurora_guide with no file gives the method and lists every other file", async () => {
  const { client, calls } = await connect(() => ({ body: {} }));
  const r = await client.callTool({ name: "aurora_guide", arguments: {} });
  const t = text(r);
  expect(t).toContain("## The loop");
  expect(t).not.toMatch(/^---/);
  for (const p of ["references/kit.md", "references/design-canvas.md", "examples/landing.md", "examples/quakes.md"]) expect(t).toContain(`\`${p}\``);
  expect(calls.filter((c) => !c.url.endsWith("/api/watch"))).toEqual([]);
});

test("aurora_guide opens a named file, trimmed to fit a tool result", async () => {
  const { client } = await connect(() => ({ body: {} }));
  const r = await client.callTool({ name: "aurora_guide", arguments: { file: "examples/quakes.md" } });
  expect(r.isError).toBeFalsy();
  expect(text(r)).toContain("more rows like these");
  expect(text(r).length).toBeLessThan(40_000);
});

test("aurora_guide refuses a file it doesn't have", async () => {
  const { client } = await connect(() => ({ body: {} }));
  const r = await client.callTool({ name: "aurora_guide", arguments: { file: "../../etc/passwd" } }).catch((e: Error) => ({ isError: true, content: [{ text: e.message }] }));
  expect(r.isError).toBe(true);
  expect(text(r)).toContain("references/kit.md");
});

test("hosted aurora_guide serves the hosted text", async () => {
  const { client } = await connect(() => ({ body: {} }), { hosted: true });
  const t = text(await client.callTool({ name: "aurora_guide", arguments: {} }));
  expect(t).not.toContain("localhost");
  expect(t).not.toContain("`look`");
});

test("a render with problems points at the guide; a clean one doesn't", async () => {
  let problems: unknown[] = [{ itemId: "a", severity: "error", message: "boom" }];
  const { client } = await connect(() => ({ body: { viewId: "demo", version: 1, problems } }));
  expect(text(await client.callTool({ name: "render", arguments: { view } }))).toContain("read aurora_guide");
  problems = [];
  expect(text(await client.callTool({ name: "render", arguments: { view } }))).not.toContain("aurora_guide");
});

test("the render tool's input schema is byte-identical to before recipes; its description opens with the recipe pointer (Task 11)", async () => {
  const { readFileSync } = await import("node:fs");
  const before = JSON.parse(readFileSync(new URL("./fixtures/render-tool.json", import.meta.url), "utf8"));
  for (const hosted of [false, true]) {
    const { client } = await connect(() => ({ body: {} }), { hosted });
    const t = (await client.listTools()).tools.find((x) => x.name === "render")!;
    expect(JSON.stringify({ description: t.description, inputSchema: t.inputSchema }, null, 2)).toBe(JSON.stringify(before[hosted ? "hosted" : "local"], null, 2));
  }
});

// ---- recipes over MCP ----

const FORBID = [/`(look|profile|variants|events|compose)`/, /localhost/, /\.ndjson/, /\/abs\//, /\.aurora\/views/, /absolute (local )?path/];
const STARTERS = ["editorial-paper", "blueprint", "seismograph"];
const guide = (client: Client, args: Record<string, unknown>) =>
  client.callTool({ name: "aurora_guide", arguments: args }).catch((e: Error) => ({ isError: true, content: [{ text: e.message }] }));

test("aurora_guide with no arguments: recipes first, building your own later, under 20,000 characters", async () => {
  for (const hosted of [false, true]) {
    const { client } = await connect(() => ({ body: {} }), { hosted });
    const t = text(await guide(client, {}));
    expect(t.indexOf("## Start from a recipe")).toBeGreaterThan(-1);
    expect(t.indexOf("## Start from a recipe")).toBeLessThan(t.indexOf("## The loop"));
    expect(t).toContain('aurora_guide({"need"');
    expect(t).not.toContain("## Recipes (optional)");
    const own = t.indexOf("## Building your own");
    expect(own).toBeGreaterThan(t.indexOf("## The loop"));
    expect(t.indexOf("Recipes and starters are options; build from scratch whenever you have a better idea.")).toBeGreaterThan(own);
    expect(t.indexOf("better idea")).toBeGreaterThan(own);
    expect(t.indexOf('aurora_guide({"find"')).toBeGreaterThan(own);
    expect(t.indexOf('aurora_guide({"recipe"')).toBeGreaterThan(own);
    expect(t.length).toBeLessThan(20_000);
  }
});

test("aurora_guide with no arguments is exactly the guide (SKILL.md for this server, then the file index), no top block", async () => {
  const { generateSkillFiles } = await import("../src/skill.ts");
  for (const hosted of [false, true]) {
    const { client } = await connect(() => ({ body: {} }), { hosted });
    const t = text(await guide(client, {}));
    const skill = generateSkillFiles({ hosted, maxRows: 12 })["SKILL.md"].replace(/^---\n[\s\S]*?\n---\n+/, "");
    expect(t.startsWith(`${skill}\n\n## Files in this guide\n`)).toBe(true);
    expect(t).not.toContain("Recipes for:");
  }
});

test("aurora_guide({need}) leads with a short top block of picks and the next call, then the whole guide", async () => {
  for (const hosted of [false, true]) {
    const { client } = await connect(() => ({ body: {} }), { hosted });
    const main = text(await guide(client, {}));
    const r = await guide(client, { need: "ukulele riff trainer" });
    expect(r.isError).toBeFalsy();
    const t = text(r);
    expect(t.endsWith(main)).toBe(true);
    const top = t.slice(0, t.length - main.length);
    expect(top.length).toBeLessThan(1500);
    expect(t).toMatch(/^(Nothing matched; these are placeholders\. )?Recipes for: ukulele riff trainer/);
    for (const axis of ["form", "look", "motion"]) expect(top.match(new RegExp(`^- \`${axis}/`, "gm"))?.length).toBe(1);
    expect(top).toMatch(/start\(|aurora_guide\(\{"(recipe|find)"/);
    expect(top).not.toContain("Also on this axis");
    expect(t.length).toBeLessThan(20_000);
    if (hosted) for (const bad of FORBID) expect(top).not.toMatch(bad);
  }
});

test("aurora_guide refuses need combined with file, find or recipe", async () => {
  const { client } = await connect(() => ({ body: {} }));
  for (const other of [{ file: "references/kit.md" }, { find: "x" }, { recipe: "look/blueprint" }]) {
    const r = await guide(client, { need: "a landing page", ...other });
    expect(r.isError).toBe(true);
    expect(text(r)).toMatch(/only one/i);
  }
});

test("hosted no-argument guide passes the hosted forbid list in its recipe sections", async () => {
  const { client } = await connect(() => ({ body: {} }), { hosted: true });
  const t = text(await guide(client, {}));
  const start = t.slice(t.indexOf("## Start from a recipe"), t.indexOf("## The loop"));
  const own = t.slice(t.indexOf("## Building your own"), t.indexOf("## Before you finish"));
  for (const bad of FORBID) { expect(start).not.toMatch(bad); expect(own).not.toMatch(bad); }
});

test("aurora_guide find ranks recipes and says they are options", async () => {
  const { client } = await connect(() => ({ body: {} }));
  const r = await guide(client, { find: "kids moon landing playful" });
  expect(r.isError).toBeFalsy();
  expect(text(r)).toContain("look/picture-book");
  expect(text(r)).toContain("These are options");
  expect(text(r).length).toBeLessThan(40_000);
});

test("aurora_guide recipe opens one recipe; an unknown one lists them all", async () => {
  const { client } = await connect(() => ({ body: {} }));
  const r = await guide(client, { recipe: "motion/fluid" });
  expect(r.isError).toBeFalsy();
  expect(text(r)).toContain("bounce: 0.2");
  expect(text(r)).not.toContain("Starter: start(");
  const bp = text(await guide(client, { recipe: "look/blueprint" }));
  expect(bp).toContain('Starter: start({"look": "blueprint"');
  // one helper builds the start call for the guide and the skill's recipe index; its default comes from DEFAULTS
  const { startCall } = await import("../src/recipes/start.ts");
  const { DEFAULTS } = await import("../src/recipes/find.ts");
  const { generateSkillFiles } = await import("../src/skill.ts");
  const call = startCall("blueprint", (await import("../src/recipes/load.ts")).recipes());
  expect(call).toContain(`default ${DEFAULTS.form}>`);
  expect(bp).toContain(`Starter: ${call}`);
  expect(generateSkillFiles()["recipes/index.md"]).toContain(`Has a starter: \`${call}\`.`);
  const startTool = (await client.listTools()).tools.find((t) => t.name === "start")!;
  expect(JSON.stringify(startTool.inputSchema)).toContain(`default ${DEFAULTS.form}`);
  const skeletons = (await import("../src/recipes/load.ts")).recipes().filter((x) => x.axis === "form" && x.files["Body.tsx"]).map((x) => x.name);
  expect(skeletons.length).toBe(5);
  expect(bp).toContain(skeletons.join(", "));
  const bad = await guide(client, { recipe: "look/nope" });
  expect(bad.isError).toBe(true);
  expect(text(bad)).toContain("look/blueprint");
  expect(text(bad)).toContain("motion/fluid");
});

test("aurora_guide refuses more than one of file, find and recipe", async () => {
  const { client } = await connect(() => ({ body: {} }));
  const r = await guide(client, { file: "references/kit.md", find: "a landing page" });
  expect(r.isError).toBe(true);
  expect(text(r)).toMatch(/only one/i);
});

test("every find and recipe answer is under 40,000 characters", async () => {
  const { recipes } = await import("../src/recipes/load.ts");
  for (const hosted of [false, true]) {
    const { client } = await connect(() => ({ body: {} }), { hosted });
    for (const r of recipes()) expect(text(await guide(client, { recipe: `${r.axis}/${r.name}` })).length, `${r.axis}/${r.name}`).toBeLessThan(40_000);
    for (const need of ["", "a landing page for a startup", "x".repeat(5000)]) expect(text(await guide(client, { find: need })).length).toBeLessThan(40_000);
  }
});

test("hosted aurora_guide recipe passes the hosted forbid list", async () => {
  const { client } = await connect(() => ({ body: {} }), { hosted: true });
  const t = text(await guide(client, { recipe: "look/seismograph" }));
  expect(t).toContain("Starter: start(");
  for (const bad of FORBID) expect(t).not.toMatch(bad);
});

test("resources: the guide and one per recipe, the same text the guide tool gives", async () => {
  const { client } = await connect(() => ({ body: {} }));
  const { resources } = await client.listResources();
  const uris = resources.map((r) => r.uri);
  expect(uris).toContain("aurora://guide");
  expect(uris).toContain("aurora://recipes/motion/fluid");
  expect(resources.find((r) => r.uri === "aurora://recipes/motion/fluid")!.mimeType).toBe("text/markdown");
  const read = await client.readResource({ uri: "aurora://recipes/motion/fluid" });
  expect((read.contents[0] as { text: string }).text).toBe(text(await guide(client, { recipe: "motion/fluid" })));
  const g = await client.readResource({ uri: "aurora://guide" });
  expect((g.contents[0] as { text: string }).text).toBe(text(await guide(client, {})));
});

test("the aurora prompt returns the guide as one user message", async () => {
  const { client } = await connect(() => ({ body: {} }));
  expect((await client.listPrompts()).prompts.find((p) => p.name === "aurora")!.description).toBe("aurora's method and recipes");
  const p = await client.getPrompt({ name: "aurora" });
  expect(p.messages).toHaveLength(1);
  expect(p.messages[0].role).toBe("user");
  expect((p.messages[0].content as { text: string }).text).toBe(text(await guide(client, {})));
});

test("buildStarterView fills a look's starter with a form's skeleton", async () => {
  const { ViewSchema } = await import("@aurora/spec");
  const { recipes } = await import("../src/recipes/load.ts");
  const { buildStarterView } = await import("../src/recipes/start.ts");
  const all = recipes();
  const r = buildStarterView(all, { viewId: "x", title: "T", look: "blueprint", form: "monitor" });
  if ("error" in r) throw new Error(r.error);
  expect(ViewSchema.safeParse(r.view).success).toBe(true);
  const v = r.view as { id: string; title: string; sections: { items: { c: { files: Record<string, string> } }[] }[] };
  expect(v.id).toBe("x");
  expect(v.title).toBe("T");
  const files = v.sections[0].items[0].c.files;
  expect(files["Body.tsx"]).toBe(all.find((x) => x.axis === "form" && x.name === "monitor")!.files["Body.tsx"]);
  expect(files["App.tsx"]).toBe(all.find((x) => x.axis === "look" && x.name === "blueprint")!.files["App.tsx"]);
  expect(files["content.ts"]).toBe(all.find((x) => x.axis === "form" && x.name === "monitor")!.files["content.ts"]);
  expect(JSON.stringify(r.view)).not.toMatch(/__(ID|TITLE|SUMMARY|FILE|BODY)__/);
  expect(r.replace).toContain("Design item `page`");
  expect((r.view as { recipe: unknown }).recipe).toEqual({ look: "blueprint", form: "monitor" });
  // form defaults to DEFAULTS.form (the explainer)
  const { DEFAULTS } = await import("../src/recipes/find.ts");
  expect(DEFAULTS.form).toBe("explainer");
  const d = buildStarterView(all, { viewId: "y", title: "T", summary: "S", look: "seismograph" });
  if ("error" in d) throw new Error(d.error);
  expect((d.view as { recipe: unknown }).recipe).toEqual({ look: "seismograph", form: DEFAULTS.form });
  expect((d.view as { summary: string }).summary).toBe("S");
  expect((d.view as typeof v).sections[0].items[0].c.files["Body.tsx"]).toBe(all.find((x) => x.axis === "form" && x.name === "explainer")!.files["Body.tsx"]);
});

test("buildStarterView names the choices when a look or form is wrong", async () => {
  const { recipes } = await import("../src/recipes/load.ts");
  const { buildStarterView } = await import("../src/recipes/start.ts");
  const all = recipes();
  const look = buildStarterView(all, { viewId: "x", title: "T", look: "nope" });
  expect("error" in look && look.error).toContain("blueprint");
  const form = buildStarterView(all, { viewId: "x", title: "T", look: "blueprint", form: "nope" });
  expect("error" in form && form.error).toContain("monitor");
  const none = buildStarterView(all, { viewId: "x", title: "T", look: "swiss-poster" });
  expect("error" in none).toBe(true);
  for (const n of STARTERS) expect((none as { error: string }).error).toContain(n);
});

test("every anchor in every starter's replace map occurs exactly once in the files buildStarterView builds", async () => {
  const { recipes } = await import("../src/recipes/load.ts");
  const { buildStarterView } = await import("../src/recipes/start.ts");
  const all = recipes();
  const forms = all.filter((r) => r.axis === "form" && r.files["Body.tsx"]).map((r) => r.name);
  expect(forms.length).toBeGreaterThan(0);
  for (const look of STARTERS)
    for (const form of forms) {
      const r = buildStarterView(all, { viewId: "x", title: "T", look, form });
      if ("error" in r) throw new Error(r.error);
      const item = (r.view as { sections: { items: { id: string; c: { files: Record<string, string> } }[] }[] }).sections[0].items[0];
      expect(r.replace).toContain(`Design item \`${item.id}\``);
      const anchors = [...r.replace.matchAll(/^- `([^`]+)` anchor `([^`]+)`/gm)].map((m) => ({ file: m[1], find: m[2] }));
      expect(anchors.length).toBeGreaterThanOrEqual(2);
      for (const a of anchors) {
        expect(item.c.files[a.file], `${look}+${form} ${a.file}`).toBeDefined();
        expect(item.c.files[a.file].split(a.find).length - 1, `${look}+${form} ${a.find}`).toBe(1);
      }
      for (const f of Object.keys(item.c.files)) expect(r.replace).toContain(`\`${f}\``);
      const sk = all.find((x) => x.axis === "form" && x.name === form)!;
      expect(item.c.files["Body.tsx"]).toBe(sk.files["Body.tsx"]);
      expect(item.c.files["content.ts"]).toBe(sk.files["content.ts"]);
      // the replace text carries the form's CONTENT type, never the files
      const type = /```ts\n([\s\S]*?)```/.exec(sk.body.split("## Skeleton")[1])![1];
      expect(r.replace).toContain(type);
      expect(r.replace).not.toMatch(/replace `Body\.tsx` whole/);
      expect(r.replace).not.toContain("export const CONTENT = {\n");
    }
});

// `start` against a real local server.
async function localServer() {
  const { mkdtemp } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { createFakeProvider } = await import("@aurora/engine");
  const { startServer } = await import("../src/server.ts");
  return startServer({ port: 0, provider: createFakeProvider({ title: "T", parts: [] }), openBrowser: () => {}, viewsDir: await mkdtemp(`${tmpdir()}/aurora-start-`), waitMs: 20, fontsOffline: true });
}
async function connectTo(baseUrl: string) {
  const server = createAuroraMcpServer({ baseUrl, cwd: "/nonexistent-aurora-test", hosted: false });
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "t", version: "1" });
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}

test("start renders a starter once, never echoes its files, and refuses an id that exists", async () => {
  const srv = await localServer();
  try {
    const client = await connectTo(srv.url);
    const r = await client.callTool({ name: "start", arguments: { viewId: "trip", title: "A trip", look: "blueprint", form: "monitor" } });
    expect(r.isError).toBeFalsy();
    const t = text(r);
    const body = JSON.parse((r.content as { text: string }[])[0].text);
    expect(body).toMatchObject({ viewId: "trip", version: 1 });
    expect(body.url).toBeTruthy();
    expect(t).toContain("Design item `page`");
    expect(t).toContain("Change the content with patch/editFile; keep or drop anything in the starter.");
    expect(t.length).toBeLessThan(2000);
    expect(t).not.toContain("const CONTENT = {\n");
    expect(t).not.toContain("import Body from");
    expect(t).not.toContain("Freezer 1");
    expect(t).toContain("allClear: string;");
    const again = await client.callTool({ name: "start", arguments: { viewId: "trip", title: "Other", look: "seismograph" } });
    expect(again.isError).toBe(true);
    expect(text(again)).toContain("a view with id trip already exists; pick a new id, or change it with patch");
    const st = JSON.parse(text(await client.callTool({ name: "status", arguments: { viewId: "trip" } })));
    expect(st.version).toBe(1);
    const saved = await (await fetch(`${srv.url}/api/views/trip`)).json();
    expect(saved.view.recipe).toEqual({ look: "blueprint", form: "monitor" });
  } finally {
    await srv.close();
  }
});

test("start, then patch editFile content.ts from the Skeleton type, gives version 2 with no errors", async () => {
  const srv = await localServer();
  try {
    const client = await connectTo(srv.url);
    const t = text(await client.callTool({ name: "start", arguments: { viewId: "mon", title: "Servers", look: "seismograph", form: "monitor" } }));
    expect(t).toContain('{"path": "content.ts"');
    const item = /Design item `([^`]+)`/.exec(t)![1];
    const content = `export const CONTENT = {\n  title: "API servers",\n  unit: "ms",\n  allClear: "All servers fast",\n  items: [\n    { name: "eu-1", value: 140, limit: 200, trend: [120, 130, 140] },\n    { name: "us-2", value: 260, limit: 200, trend: [180, 220, 260] },\n  ],\n};\n`;
    const p = await client.callTool({ name: "patch", arguments: { viewId: "mon", baseVersion: 1, ops: [{ op: "editFile", id: item, path: "content.ts", content }] } });
    expect(p.isError).toBeFalsy();
    const body = JSON.parse((p.content as { text: string }[])[0].text);
    expect(body.version).toBe(2);
    expect((body.problems ?? []).filter((x: { severity: string }) => x.severity === "error")).toEqual([]);
  } finally {
    await srv.close();
  }
});

test("start, then patch editFile on an anchor from its replace map, gives version 2", async () => {
  const srv = await localServer();
  try {
    const client = await connectTo(srv.url);
    const t = text(await client.callTool({ name: "start", arguments: { viewId: "e2e", title: "E2E", look: "editorial-paper", form: "story" } }));
    const item = /Design item `([^`]+)`/.exec(t)![1];
    const [, file, find] = /^- `([^`]+)` anchor `([^`]+)`/m.exec(t)!;
    const p = await client.callTool({ name: "patch", arguments: { viewId: "e2e", baseVersion: 1, ops: [{ op: "editFile", id: item, path: file, edits: [{ find, replace: `${find} /* edited */` }] }] } });
    expect(p.isError).toBeFalsy();
    expect(JSON.parse((p.content as { text: string }[])[0].text).version).toBe(2);
  } finally {
    await srv.close();
  }
});

test("start proceeds only on a 404: a 401 or an unreachable server makes no POST", async () => {
  const { client, calls } = await connect((c) => ({ status: 401, body: { error: "bad key" } }));
  const r = await client.callTool({ name: "start", arguments: { viewId: "z", title: "Z", look: "blueprint" } });
  expect(r.isError).toBe(true);
  expect(text(r)).toContain("401");
  expect(calls.filter((c) => c.method === "POST" && c.url.endsWith("/api/views"))).toEqual([]);

  const posts: string[] = [];
  const down = (async (url: string, init?: RequestInit) => { if (init?.method === "POST") posts.push(url); throw new Error("connect ECONNREFUSED"); }) as typeof fetch;
  const server = createAuroraMcpServer({ baseUrl: "http://localhost:9", fetch: down, cwd: "/w", hosted: true });
  const [a, b] = InMemoryTransport.createLinkedPair();
  const c2 = new Client({ name: "t", version: "1" });
  await Promise.all([server.connect(a), c2.connect(b)]);
  const u = await c2.callTool({ name: "start", arguments: { viewId: "z", title: "Z", look: "blueprint" } });
  expect(u.isError).toBe(true);
  expect(text(u)).toContain("unreachable");
  expect(posts).toEqual([]);
});

test("start with a bad look or form is an error naming the choices, with no POST", async () => {
  const { client, calls } = await connect((c) => ({ status: 404, body: { error: "no view" } }));
  const r = await client.callTool({ name: "start", arguments: { viewId: "z", title: "Z", look: "swiss-poster" } });
  expect(r.isError).toBe(true);
  expect(text(r)).toContain("blueprint");
  expect(calls.filter((c) => c.method === "POST" && c.url.endsWith("/api/views"))).toEqual([]);
});
