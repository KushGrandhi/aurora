import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { generateSkillFiles } from "./skill.ts";

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/** `aurora skill [--out <dir>] [--from <url>]`: write the skill folder, from this build or from the server at <url> (key from env AURORA_KEY). */
export async function writeSkill(argv: string[], env: NodeJS.ProcessEnv = process.env): Promise<void> {
  const arg = (flag: string) => { const i = argv.indexOf(flag); return i >= 0 && argv[i + 1] ? argv[i + 1] : undefined; };
  const out = arg("--out");
  // --out names the skill folder; a path ending in SKILL.md (the old form) means its folder.
  const given = out ? path.resolve(out) : path.join(homedir(), ".claude", "skills", "aurora");
  const dir = path.basename(given) === "SKILL.md" ? path.dirname(given) : given;
  let files: Record<string, string>;
  const from = arg("--from");
  if (from) {
    const base = from.replace(/\/+$/, "");
    let url: URL;
    try { url = new URL(`${base}/api/skill`); } catch {
      console.error(`aurora skill: --from ${from} is not a URL`);
      process.exitCode = 1;
      return;
    }
    // The key goes in a header: never send it in clear text off this machine.
    if (env.AURORA_KEY && url.protocol === "http:" && !LOOPBACK.has(url.hostname)) {
      console.error(`aurora skill: refusing to send AURORA_KEY over plain http to ${url.host}; use an https:// URL (http is allowed only for localhost, 127.0.0.1 or ::1)`);
      process.exitCode = 1;
      return;
    }
    const res = await fetch(url, { headers: env.AURORA_KEY ? { authorization: `Bearer ${env.AURORA_KEY}` } : {} });
    if (res.status !== 200) {
      console.error(`aurora skill: ${res.status} from ${from}`);
      process.exitCode = 1;
      return;
    }
    files = ((await res.json()) as { files: Record<string, string> }).files;
  } else files = generateSkillFiles();
  const bad = (why: string) => new Error(`aurora skill: bad response from server: ${why}`);
  if (!files || typeof files !== "object" || Array.isArray(files)) throw bad("files is not an object");
  const planned: [string, string][] = [];
  for (const [key, text] of Object.entries(files)) {
    if (typeof text !== "string") throw bad(`${JSON.stringify(key)} is not text`);
    const file = path.resolve(dir, key);
    const rel = path.relative(dir, file);
    if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) throw bad(`${JSON.stringify(key)} is outside the skill folder`);
    planned.push([file, text]);
  }
  for (const [file, text] of planned) {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, text);
  }
  console.log(`wrote ${dir}`);
}
