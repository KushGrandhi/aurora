import { DEFAULTS } from "./find.ts";
import type { Recipe } from "./load.ts";

const PLACEHOLDERS = ["__ID__", "__TITLE__", "__SUMMARY__", "__FILE__", "__BODY__", "__CONTENT__"] as const;
type Fill = Record<(typeof PLACEHOLDERS)[number], string | undefined>;

/** Replace every string value that is exactly a placeholder; a placeholder with no value drops its key. */
function fill(v: unknown, values: Fill): unknown {
  if (typeof v === "string") return (PLACEHOLDERS as readonly string[]).includes(v) ? values[v as keyof Fill] : v;
  if (Array.isArray(v)) return v.map((x) => fill(x, values));
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) {
      const y = fill(x, values);
      if (y !== undefined) out[k] = y;
    }
    return out;
  }
  return v;
}

/** A recipe's `## <heading>` section, up to the next heading: a look's Starter (item id, files, anchors), a form's Skeleton (CONTENT's type). */
function section(body: string, heading: string): string {
  const i = body.search(new RegExp(`^## ${heading}\\s*$`, "m"));
  if (i < 0) return "";
  const rest = body.slice(i);
  const next = rest.slice(1).search(/^## /m);
  return (next < 0 ? rest : rest.slice(0, next + 1)).trim();
}

/** The forms whose skeleton a starter can take. */
export function formsWithSkeleton(all: Recipe[]): string[] {
  return all.filter((r) => r.axis === "form" && r.files["Body.tsx"]).map((r) => r.name);
}

/** Whether a look has a starter `start` can render. */
export const hasStarter = (r: Recipe): boolean => r.axis === "look" && !!r.files["view.json"] && !!r.files["App.tsx"];

/** The `start` call for a look with a starter, as the guide and the skill's recipe index show it. */
export function startCall(look: string, all: Recipe[]): string {
  return `start({"look": "${look}", "viewId": "<id>", "title": "<title>", "form": "<one of ${formsWithSkeleton(all).join(", ")}; default ${DEFAULTS.form}>"})`;
}

/**
 * A look's starter view filled with a form's skeleton (`form` defaults to DEFAULTS.form), plus the look's replace map.
 * The view carries `recipe: { look, form }`, a label only.
 * Never touches the network: the `start` tool POSTs the view.
 */
export function buildStarterView(
  all: Recipe[],
  a: { viewId: string; title: string; summary?: string; look: string; form?: string },
): { view: unknown; replace: string } | { error: string } {
  const looks = all.filter((r) => r.axis === "look");
  const starters = looks.filter(hasStarter).map((r) => r.name);
  const look = looks.find((r) => r.name === a.look);
  if (!look) return { error: `no look "${a.look}"; looks: ${looks.map((r) => r.name).join(", ")}. Looks with a starter: ${starters.join(", ")}` };
  if (!starters.includes(look.name)) return { error: `look "${look.name}" has no starter; looks with one: ${starters.join(", ")}. Or build it with render.` };
  const forms = all.filter((r) => r.axis === "form");
  const skeletons = formsWithSkeleton(all);
  const formName = a.form ?? DEFAULTS.form;
  const form = forms.find((r) => r.name === formName);
  if (!form) return { error: `no form "${formName}"; forms: ${forms.map((r) => r.name).join(", ")}. Forms with a skeleton: ${skeletons.join(", ")}` };
  if (!skeletons.includes(form.name)) return { error: `form "${form.name}" has no skeleton; forms with one: ${skeletons.join(", ")}` };
  let raw: unknown;
  try {
    raw = JSON.parse(look.files["view.json"]);
  } catch (e) {
    return { error: `look "${look.name}": its starter view.json is not JSON (${(e as Error).message})` };
  }
  const filled = fill(raw, { __ID__: a.viewId, __TITLE__: a.title, __SUMMARY__: a.summary, __FILE__: look.files["App.tsx"], __BODY__: form.files["Body.tsx"], __CONTENT__: form.files["content.ts"] });
  const view = filled && typeof filled === "object" && !Array.isArray(filled)
    ? { ...(filled as Record<string, unknown>), recipe: { look: look.name, form: form.name } }
    : filled;
  return { view, replace: [section(look.body, "Starter"), section(form.body, "Skeleton")].filter(Boolean).join("\n\n") };
}
