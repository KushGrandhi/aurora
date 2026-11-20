import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { generateSkillFiles } from "./skill.ts";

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
    const res = await fetch(`${base}/api/skill`, { headers: env.AURORA_KEY ? { authorization: `Bearer ${env.AURORA_KEY}` } : {} });
    if (res.status !== 200) {
      console.error(`aurora skill: ${res.status} from ${from}`);
      process.exitCode = 1;
      return;
    }
    files = ((await res.json()) as { files: Record<string, string> }).files;
  } else files = generateSkillFiles();
  for (const [rel, text] of Object.entries(files)) {
    const file = path.resolve(dir, rel);
    if (path.relative(dir, file).startsWith("..")) throw new Error(`aurora skill: refusing to write outside ${dir}: ${rel}`);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, text);
  }
  console.log(`wrote ${dir}`);
}
