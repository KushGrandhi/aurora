import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { portableSchema } from "./portableSchema.ts";
import { PatchOpSchema, ViewSchema } from "@aurora/spec";
import { forServer, generateSkillFiles } from "./skill.ts";
import { recipes, type Recipe } from "./recipes/load.ts";
import { DEFAULTS, findRecipes, formatFind, formatPicks } from "./recipes/find.ts";
import { buildStarterView, hasStarter, startCall } from "./recipes/start.ts";

/** The guide tool's name: prefixed, because "guide" alone collides with other servers' tools (Claude Docs has one). */
export const GUIDE = "aurora_guide";

const guideCache = new Map<boolean, Record<string, string>>();
/** The skill as the guide tool serves it: text for this server, big inline datasets cut so every file fits a tool result. */
function guideFiles(hosted: boolean): Record<string, string> {
  let files = guideCache.get(hosted);
  if (!files) {
    files = generateSkillFiles({ hosted, maxRows: 12 });
    files["SKILL.md"] = files["SKILL.md"].replace(/^---\n[\s\S]*?\n---\n+/, "");
    guideCache.set(hosted, files);
  }
  return files;
}
export const GUIDE_PATHS = Object.keys(generateSkillFiles()).filter((p) => p !== "SKILL.md" && !p.startsWith("recipes/")) as [string, ...string[]];

function guideIndex(files: Record<string, string>): string {
  const lines = GUIDE_PATHS.map((p) => `- \`${p}\`: ${(files[p].match(/^# (.+)$/m)?.[1] ?? "").replace(/^Example: /, "")}`);
  return `## Files in this guide\n\nOpen one with ${GUIDE}({"file": "<path>"}) whenever the text above names it.\n\n${lines.join("\n")}\n`;
}

/** The main guide: the method, then the index of the other files. */
function mainGuide(hosted: boolean): string {
  const files = guideFiles(hosted);
  return `${files["SKILL.md"]}\n\n${guideIndex(files)}`;
}

const recipeId = (r: Recipe) => `${r.axis}/${r.name}`;
/** A recipe as the guide tool and its resource serve it: the body for this server, and the start call when it has a starter. */
function recipeText(r: Recipe, hosted: boolean): string {
  const body = forServer(r.body, hosted).trimEnd();
  if (!hasStarter(r)) return `${body}\n`;
  return `${body}\n\nStarter: ${startCall(r.name, recipes())} renders this look as a working page to build on.\n`;
}

const INSTRUCTIONS = `aurora draws views (JSON) as designed, animated pages and gives each one a link. Start by calling ${GUIDE}({"need": "<what you are making>"}): it hands you a recipe (a form, a look, a motion) and usually a start call that renders a working page for you to edit.
The same answer holds the method: choose the form and look first (the recipe's are the default), build one whole-page \`design\` (React + Tailwind) that reads your queries, render then patch one call at a time with baseVersion, and fix everything status reports.
Before a design or a story, open the closest example with ${GUIDE}({"file": "examples/…"}), and references/design-canvas.md and references/kit.md.
Generic tiles, default charts and boxes in rows look machine-made: don't ship them.
If the task needs something no recipe fits, build your own page with render; the guide's method explains how.`;

const DIGEST = `For a recipe and a starter page, call ${GUIDE}({"need": "<what you are making>"}) first if you haven't in this conversation: it also holds the method and worked examples. In short: beyond a one-number answer, the view is one section holding one \`design\` item (display "page", React files, data: [queries]) with its own palette, fonts and controls; render the frame, add the rest with patch one call at a time passing baseVersion, then fix every problem status reports. `;

const DataSchema = z.union([
  z.string(),
  z.object({ path: z.string(), format: z.string().optional() }),
  z.object({ inline: z.array(z.unknown()) }),
  z.record(z.string(), z.union([z.string(), z.object({ path: z.string(), format: z.string().optional() }), z.object({ inline: z.array(z.unknown()) })])),
]).describe("An absolute file path, {path}, {inline: [rows]}, or a map of dataset name → one of those");

type ToolResult = { content: ({ type: "text"; text: string } | { type: "image"; data: string; mimeType: string })[]; isError?: boolean };

/** aurora's tools for any MCP harness. Each call forwards to the shared local server's HTTP API. */
/**
 * `hosted`: the tools for hosted aurora over HTTP: no compose, look, variants, events or profile (off or file-only
 * there), and the descriptions say datasets are inline only. `headers` go on every forwarded call (the bearer key).
 */
export function createAuroraMcpServer(opts: { baseUrl: string; fetch?: typeof fetch; cwd: string; hosted?: boolean; headers?: Record<string, string> }): McpServer {
  const f = opts.fetch ?? fetch;
  // `status` is the HTTP status, or 0 when the server could not be reached.
  const request = async (method: "GET" | "POST", path: string, body?: unknown): Promise<{ status: number; result: ToolResult }> => {
    try {
      const res = await f(opts.baseUrl + path, {
        method,
        headers: { ...opts.headers, ...(body !== undefined ? { "content-type": "application/json" } : {}) },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
      const text = await res.text();
      if (!res.ok) {
        let message = text;
        try {
          message = JSON.parse(text).error ?? text;
        } catch {}
        return { status: res.status, result: { content: [{ type: "text", text: `aurora error (${res.status}): ${message}` }], isError: true } };
      }
      return { status: res.status, result: { content: [{ type: "text", text }] } };
    } catch (e) {
      return { status: 0, result: { content: [{ type: "text", text: `aurora server unreachable at ${opts.baseUrl}: ${(e as Error).message}` }], isError: true } };
    }
  };
  const call = async (method: "GET" | "POST", path: string, body?: unknown): Promise<ToolResult> => (await request(method, path, body)).result;
  const id = (s: string) => encodeURIComponent(s);

  const hosted = !!opts.hosted;
  const HOSTED_DATA = " Hosted aurora: datasets are inline only, {inline: [rows]} with the rows in the view; file paths and URLs are not read. Media must be http(s) URLs.";

  const server = new McpServer({ name: "aurora", version: "0.2.0" }, { instructions: INSTRUCTIONS });
  server.registerTool(GUIDE, {
    description: `Start here: call it with {"need": "<what you are making>"} before your first render; it suggests a recipe (form, look, motion) and the call that starts a working page, then gives the method. With no arguments it gives just the method: design language, component and kit reference, worked examples, and the other files, which you open with {"file": "<path>"}. Read-only.`,
    inputSchema: {
      need: z.string().optional().describe("What you are making, in a few words; returns the best recipe per axis and the next call, then the guide"),
      file: z.enum(GUIDE_PATHS).optional().describe("A file the guide names, e.g. references/kit.md or examples/landing.md; leave out for the main guide"),
      find: z.string().optional().describe("Optional: what you are making, in a few words; returns the recipes (form, look, motion) that fit it"),
      recipe: z.string().optional().describe('Optional: one recipe to open, as "axis/name", e.g. "look/blueprint"'),
    },
  }, async ({ need, file, find, recipe }) => {
    const err = (text: string): ToolResult => ({ content: [{ type: "text", text }], isError: true });
    if ([need, file, find, recipe].filter((x) => x !== undefined).length > 1) return err(`Pass only one of need, file, find or recipe to ${GUIDE}.`);
    if (need !== undefined) {
      const all = recipes();
      return { content: [{ type: "text", text: `${forServer(formatPicks(need, findRecipes(all, need, 1), all), hosted)}\n\n---\n\n${mainGuide(hosted)}` }] };
    }
    if (find !== undefined) {
      const all = recipes();
      return { content: [{ type: "text", text: forServer(formatFind(find, findRecipes(all, find), all), hosted) }] };
    }
    if (recipe !== undefined) {
      const all = recipes();
      const r = all.find((x) => recipeId(x) === recipe.trim());
      if (!r) return err(`No recipe "${recipe}". Recipes: ${all.map(recipeId).join(", ")}`);
      return { content: [{ type: "text", text: recipeText(r, hosted) }] };
    }
    if (!file) return { content: [{ type: "text", text: mainGuide(hosted) }] };
    return { content: [{ type: "text", text: guideFiles(hosted)[file] }] };
  });
  // The guide and every recipe as resources, and the guide as a prompt: extras for clients that surface them.
  server.registerResource("guide", "aurora://guide", { title: "aurora guide", description: "aurora's method: the main guide", mimeType: "text/markdown" },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: mainGuide(hosted) }] }));
  for (const r of recipes())
    server.registerResource(`recipe-${r.axis}-${r.name}`, `aurora://recipes/${recipeId(r)}`, { title: r.title, description: r.when, mimeType: "text/markdown" },
      async (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: recipeText(r, hosted) }] }));
  server.registerPrompt("aurora", { description: "aurora's method and recipes" },
    () => ({ messages: [{ role: "user", content: { type: "text", text: mainGuide(hosted) } }] }));
  // A model that skipped the guide hears about it where it hurts: on a result that reports problems.
  const withHint = async (r: Promise<ToolResult>): Promise<ToolResult> => {
    const out = await r;
    if (out.isError) return { ...out, content: [...out.content, { type: "text", text: `If this is about the view's shape, ${GUIDE} (and its references/components.md and references/design-canvas.md) documents every field.` }] };
    try {
      const body = JSON.parse((out.content[0] as { text: string }).text) as { problems?: { severity?: string }[] };
      if (body.problems?.some((p) => p.severity === "error" || p.severity === "warning"))
        return { ...out, content: [...out.content, { type: "text", text: `To fix these, read ${GUIDE} and the reference it names for that part (e.g. ${GUIDE}({"file": "references/design-canvas.md"})).` }] };
    } catch {}
    return out;
  };
  server.registerTool("render", {
    description: DIGEST + (hosted
      ? "Create a view (or replace it entirely when the id exists). Returns {viewId, version, url, problems}; url is the view's view-only share link, so give it to the person." + HOSTED_DATA
      : "Show a view on the aurora screen (creates it, or replaces it entirely when the id exists). Returns {viewId, version, url, problems}. For a live build-up, render the frame (title + sections) first, then add components one patch at a time."),
    inputSchema: { view: ViewSchema },
  }, ({ view }) => withHint(call("POST", "/api/views", { view })));
  server.registerTool("patch", {
    description: "Change a view in place by id: an ordered list of ops (set, addSection, removeSection, moveSection, add, update, replace, remove, move, addQuery, addDataset, addParam, removeParam, editFile, deleteFile), applied all-or-nothing. For designs, editFile with edits [{find, replace}] changes a few lines without resending files. Pass baseVersion (the version you last saw); if the person picked another version on screen the result says rebased: true." + (hosted ? HOSTED_DATA : ""),
    inputSchema: { viewId: z.string(), ops: z.array(PatchOpSchema), baseVersion: z.number().int().optional() },
  }, ({ viewId, ops, baseVersion }) => withHint(call("POST", `/api/views/${id(viewId)}/patch`, { ops, ...(baseVersion !== undefined ? { baseVersion } : {}) })));
  server.registerTool("start", {
    description: "Optional: render a working starter for a look (with a form's layout) to build on. You can always build with render instead.",
    inputSchema: {
      viewId: z.string().describe("A new view id (^[A-Za-z_]\\w*$); start never replaces a view"),
      title: z.string(),
      summary: z.string().optional(),
      look: z.string().describe("A look with a starter, e.g. blueprint"),
      form: z.string().optional().describe(`A form with a skeleton; default ${DEFAULTS.form}`),
    },
  }, async ({ viewId, title, summary, look, form }) => {
    const built = buildStarterView(recipes(), { viewId, title, summary, look, form });
    if ("error" in built) return { content: [{ type: "text", text: built.error }], isError: true };
    // Only a 404 means the id is free. Any other answer (a view, a 401, a 5xx, no server) stops here, with no POST.
    // Not atomic: the HTTP API has no create-if-absent, so two concurrent starts with one id can both pass.
    const seen = await request("GET", `/api/views/${id(viewId)}/status`);
    if (!seen.result.isError) return { content: [{ type: "text", text: `a view with id ${viewId} already exists; pick a new id, or change it with patch` }], isError: true };
    if (seen.status !== 404) return seen.result;
    const out = await withHint(call("POST", "/api/views", { view: built.view }));
    if (out.isError) return out;
    return { ...out, content: [...out.content, { type: "text", text: `${forServer(built.replace, hosted)}\n\nChange the content with patch/editFile; keep or drop anything in the starter.` }] };
  });
  server.registerTool("status", {
    description: "Current version of a view, its problems (validation, data and screen render errors) and items no screen has confirmed yet (unverified). Check after render/patch when problems were reported.",
    inputSchema: { viewId: z.string() },
  }, ({ viewId }) => call("GET", `/api/views/${id(viewId)}/status`));
  // Local only: look, profile, variants, events and compose (screenshots, files, a watching screen, the composer).
  if (!hosted) server.registerTool("look", {
    description: "See the view as a person sees it: screenshots from a headless browser, top to bottom, one per story step. Default: desktop only (about 6 pictures, ~7k tokens); add \"phone\" to sizes to check the phone layout, or pass a section id to look at just that part. Use it after building and after big changes; compare what you see with your story outline and the look you chose, then fix what's off.",
    inputSchema: { viewId: z.string(), sizes: z.array(z.enum(["desktop", "phone"])).max(2).optional(), section: z.string().optional(), maxShots: z.number().int().min(1).max(12).optional() },
  }, async ({ viewId, sizes, section, maxShots }) => {
    const r = await call("POST", `/api/views/${id(viewId)}/look`, { sizes, section, maxShots });
    if (r.isError) return r;
    const out = JSON.parse((r.content[0] as { text: string }).text) as { version: number; shots: { file: string; caption: string }[] };
    const content: ToolResult["content"] = [{ type: "text", text: `v${out.version}: ${out.shots.length} pictures` }];
    for (const s of out.shots) {
      content.push({ type: "text", text: s.caption });
      content.push({ type: "image", data: (await readFile(s.file)).toString("base64"), mimeType: "image/jpeg" });
    }
    return { content };
  });
  if (!hosted) server.registerTool("profile", {
    description: "Profile data files before writing queries: column names, types, summary stats and sample rows. Data never needs to pass through your context.",
    inputSchema: { data: DataSchema },
  }, ({ data }) => call("POST", "/api/profile", { data }));
  server.registerTool("version", {
    description: "Version history of a view: action 'history' lists versions; 'pick' makes an older version current (as a new version); 'revertItem' restores one item from an older version.",
    inputSchema: { viewId: z.string(), action: z.enum(["history", "pick", "revertItem"]), version: z.number().int().optional(), itemId: z.string().optional() },
  }, ({ viewId, action, version, itemId }) => {
    if (action === "history") return call("GET", `/api/views/${id(viewId)}/history`);
    if (action === "pick") return call("POST", `/api/views/${id(viewId)}/pick`, { version });
    return call("POST", `/api/views/${id(viewId)}/revert`, { itemId, version });
  });
  if (!hosted) server.registerTool("variants", {
    description: "Offer 2 or 3 alternatives side by side on the screen (e.g. three hero designs). Each is a label plus patch ops applied to the current view; none becomes a version until the person picks one. Then call events (with waitMs) to learn which they chose: a \"aurora:variant-picked\" event.",
    inputSchema: { viewId: z.string(), variants: z.array(z.object({ label: z.string(), ops: z.array(PatchOpSchema) })), baseVersion: z.number().int().optional() },
  }, ({ viewId, variants, baseVersion }) => call("POST", `/api/views/${id(viewId)}/variants`, { variants, ...(baseVersion !== undefined ? { baseVersion } : {}) }));
  if (!hosted) server.registerTool("events", {
    description: "What the person did on screen: clicks your design sent with aurora.send(name, payload), and variant picks. Pass after (the last seq you saw) and waitMs (up to 60000) to wait until they act.",
    inputSchema: { viewId: z.string(), after: z.number().int().optional(), waitMs: z.number().int().min(0).max(60_000).optional() },
  }, ({ viewId, after, waitMs }) => call("GET", `/api/views/${id(viewId)}/events?after=${after ?? 0}&wait=${waitMs ?? 0}`));
  if (!hosted) server.registerTool("compose", {
    description: "Fallback for callers that want aurora's built-in composer: give data and an intent; aurora's own model designs the view. Prefer composing the view yourself with render/patch.",
    inputSchema: { data: DataSchema, intent: z.string().optional() },
  }, ({ data, intent }) => call("POST", "/api/render", { data, ...(intent ? { intent } : {}) }));

  // tools/list goes out in the portable subset strict clients accept (ChatGPT rejects tuple schemas); calls are
  // still validated against the full zod schemas. The SDK keeps one handler per method: wrap the one it set.
  const handlers = (server.server as unknown as { _requestHandlers: Map<string, (req: unknown, extra: unknown) => Promise<{ tools: { inputSchema: unknown }[] }>> })._requestHandlers;
  const list = handlers.get("tools/list");
  if (!list) throw new Error("aurora: the MCP SDK no longer keeps a tools/list handler where expected");
  handlers.set("tools/list", async (req, extra) => {
    const r = await list(req, extra);
    return { ...r, tools: r.tools.map((t) => ({ ...t, inputSchema: portableSchema(t.inputSchema) })) };
  });

  if (!opts.hosted) void call("POST", "/api/watch", { dir: opts.cwd }); // file streaming in this harness's working folder
  return server;
}

async function healthy(baseUrl: string): Promise<boolean> {
  try {
    return (await fetch(`${baseUrl}/api/health`, { signal: AbortSignal.timeout(1000) })).ok;
  } catch {
    return false;
  }
}

/** `aurora mcp`: make sure the shared server runs (start it detached if not), then serve MCP over stdio. */
export async function runMcp(opts: { baseUrl: string; cwd: string }): Promise<void> {
  if (!(await healthy(opts.baseUrl))) {
    const cli = fileURLToPath(new URL("./cli.ts", import.meta.url));
    spawn(process.execPath, [...process.execArgv, cli, "serve"], { detached: true, stdio: "ignore", env: process.env }).unref();
    const t = Date.now();
    while (!(await healthy(opts.baseUrl))) {
      if (Date.now() - t > 10_000) throw new Error(`aurora server did not start at ${opts.baseUrl}`);
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  const server = createAuroraMcpServer(opts);
  await server.connect(new StdioServerTransport());
}
