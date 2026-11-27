// The gallery's own parts: the stage switch, a chapter's header, a specimen (live part, purpose, props) and its code.
import { Fragment, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Display, Segmented } from "aurora/kit";

export type Mode = "light" | "dark";
export const CHAPTERS = [
  { id: "fluid", n: "01", name: "Fluid", parts: 11, line: "Material, springs and one accent: Apple-style controls that answer the moment they are touched.", use: "tools, settings, product pages", avoid: "nothing: it is the default look" },
  { id: "paper", n: "02", name: "Paper", parts: 4, line: "Flat hand-cut shapes layered at real depth, with puppets that swing on brads.", use: "fables, nature, crafts, teaching", avoid: "dense data, grave subjects" },
  { id: "neon", n: "03", name: "Neon", parts: 7, line: "Synthwave at dusk: faceted solids, glowing tubes and a grid racing to a banded sun.", use: "music, games, night, launches", avoid: "long reading, sober subjects" },
  { id: "film", n: "04", name: "Film", parts: 3, line: "A projected picture in a 4:3 gate, alive with weave and flicker, with words on intertitles.", use: "history, early technology, chapters", avoid: "live data, colour charts, safety" },
  { id: "effects", n: "05", name: "Shared effects", parts: 3, line: "Stepped time, line boil and film grain: the hand-made texture the other styles build on.", use: "a drawn or projected feel", avoid: "decoration on every page" },
] as const;
export type ChapterId = (typeof CHAPTERS)[number]["id"];

const read = (): Mode => (document.documentElement.classList.contains("dark") ? "dark" : "light");

/**
 * The stage the page is on. aurora sets it (the `dark` class on <html>); the switch sets the same class, so the two agree.
 * The switch only changes that class for this visit: the screen's own theme toggle wins again on reload.
 */
export function useStage(): [Mode, (m: Mode) => void] {
  const [mode, setMode] = useState<Mode>(read);
  useEffect(() => {
    const mo = new MutationObserver(() => setMode(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return [mode, (m) => document.documentElement.classList.toggle("dark", m === "dark")];
}

export function StageSwitch() {
  const [mode, setMode] = useStage();
  return <Segmented label="Stage" value={mode} onChange={setMode} options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} />;
}

/** Remounts its children when the stage flips, so parts that read colours once (3D materials, surfaces) redraw in the new ones. */
export function Staged({ children }: { children: ReactNode }) {
  const [mode] = useStage();
  return <Fragment key={mode}>{children}</Fragment>;
}

/** True while the element is on screen or close to it. */
export function useNear(ref: RefObject<Element>, margin = "40% 0px"): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, [margin]);
  return near;
}

/** Mounts a heavy part (a 3D scene) only while it is near the screen, holding its place otherwise. */
export function Near({ children, minHeight }: { children: ReactNode; minHeight: string | number }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useNear(ref);
  return <div ref={ref} style={{ minHeight }}>{near ? children : null}</div>;
}

export function Chapter({ id, children }: { id: ChapterId; children: ReactNode }) {
  const c = CHAPTERS.find((x) => x.id === id)!;
  return (
    <section id={id} data-chapter={id} className={`ch ch-${id} bg-page text-ink`}>
      <header className="mx-auto grid max-w-[1200px] gap-6 px-4 pb-10 pt-20 md:grid-cols-[1fr_auto] md:items-end md:px-10 md:pt-28">
        <div className="min-w-0">
          <p className="g-kicker">{c.n} · {c.parts} {c.parts === 1 ? "part" : "parts"}</p>
          <Display size="title" className="mt-3 text-ink">{c.name}</Display>
          <Display size="body" className="mt-3 max-w-[58ch] text-ink-2">{c.line}</Display>
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[14px] text-ink-2"><span><b className="text-ink">For</b> {c.use}</span><span><b className="text-ink">Not for</b> {c.avoid}</span></p>
        </div>
        <div className="flex items-center gap-3"><span className="g-kicker">Stage</span><StageSwitch /></div>
      </header>
      <Staged>{children}</Staged>
    </section>
  );
}

/** One part: shown live, what it is for, and the props that made it. */
export function Specimen({ name, purpose, code, children, wide = false, tall = false }: { name: string; purpose: string; code: string; children: ReactNode; wide?: boolean; tall?: boolean }) {
  return (
    <article data-specimen={name} className={`min-w-0 ${wide ? "md:col-span-2" : ""}`}>
      <div className="g-box" style={tall ? { minHeight: 320 } : undefined}>{children}</div>
      <h3 className="g-name mt-5 text-ink">{name}</h3>
      <p className="mt-1 text-[15px] leading-[1.5] text-ink-2">{purpose}</p>
      <Code text={code} />
    </article>
  );
}

export function Parts({ children }: { children: ReactNode }) {
  return <div className="mx-auto grid max-w-[1200px] gap-x-8 gap-y-14 px-4 pb-24 pt-16 md:grid-cols-2 md:px-10 md:pb-32">{children}</div>;
}

// a light touch of colour: component tags in the accent, strings quieter
const TOKENS = /(<\/?[A-Z][\w.]*|\/?>)|("[^"]*")/g;
function paint(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKENS)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    out.push(<span key={m.index} className={m[1] ? "t" : "s"}>{m[0]}</span>);
    last = m.index! + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

/** Props as copyable code. The clipboard may be off in a sandbox: then the text is selected for the reader to copy. */
export function Code({ text }: { text: string }) {
  const ref = useRef<HTMLElement>(null);
  const [said, setSaid] = useState("");
  const say = (s: string) => { setSaid(s); setTimeout(() => setSaid(""), 1600); };
  const select = () => {
    const r = document.createRange();
    r.selectNodeContents(ref.current!);
    const s = getSelection();
    s?.removeAllRanges();
    s?.addRange(r);
    say("Selected");
  };
  const copy = () => {
    try {
      const p = navigator.clipboard?.writeText(text);
      if (p) p.then(() => say("Copied"), select);
      else select();
    } catch {
      select();
    }
  };
  return (
    <div className="g-code">
      <pre><code ref={ref}>{paint(text)}</code></pre>
      <button type="button" className="g-copy kit-focus" onClick={copy} aria-label="Copy this code">{said || "Copy"}</button>
    </div>
  );
}
