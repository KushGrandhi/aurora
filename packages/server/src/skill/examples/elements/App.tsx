// The element gallery: every style part in aurora/kit, live, in five chapters. Each chapter wears its own look (its
// tokens are re-set on the chapter, so everything inside follows) on both stages; the switch flips the whole page.
import { Boil, Cutout, Display, NeonText, Pane, Stagger } from "aurora/kit";
import { CHAPTERS, StageSwitch, type ChapterId } from "./Gallery";
import Fluid from "./Fluid";
import Paper from "./Paper";
import Neon from "./Neon";
import Film from "./Film";
import Effects from "./Effects";

const CSS = `
.g { font-family: var(--aurora-body); }
.g-kicker { font: 600 12px/1.3 var(--aurora-body); letter-spacing: .14em; text-transform: uppercase; color: var(--ink-2); }
.g-name { font: 600 15px/1.3 var(--aurora-mono); letter-spacing: -.01em; }
.g-box { position: relative; display: grid; place-items: center; min-height: 240px; padding: 28px 20px; border-radius: 22px; background: color-mix(in srgb, var(--ink) 4%, var(--page)); overflow: hidden; }
.g-code { position: relative; margin-top: 14px; border-radius: 14px; background: color-mix(in srgb, var(--ink) 6%, transparent); }
.g-code pre { margin: 0; padding: 14px 76px 14px 16px; font: 12.5px/1.65 var(--aurora-mono); white-space: pre-wrap; overflow-wrap: anywhere; color: var(--ink); }
.g-code .t { color: var(--accent); } .g-code .s { color: var(--ink-2); }
.g-copy { position: absolute; top: 9px; right: 9px; font: 600 11px/1 var(--aurora-body); letter-spacing: .08em; text-transform: uppercase; padding: 7px 10px; border-radius: 999px; color: var(--ink); background: color-mix(in srgb, var(--ink) 9%, transparent); cursor: pointer; }
.g-ticket { display: flex; flex-direction: column; justify-content: flex-start; text-align: left; border-radius: 26px; padding: 18px 18px 20px; background: color-mix(in srgb, var(--ink) 4%, var(--page)); transition: translate .3s var(--ease), background .3s; cursor: pointer; }
.g-ticket:hover { background: color-mix(in srgb, var(--ink) 7%, var(--page)); }
@media (prefers-reduced-motion: no-preference) { .g-ticket:hover { translate: 0 -3px; } }
.g-glyph { height: 92px; border-radius: 16px; display: grid; place-items: center; overflow: hidden; margin-bottom: 16px; }
.ch-paper { --muted:#6F6458; --page:#EFE6D2; --surface:#FBF7EE; --raised:#FBF7EE; --ink:#2A2522; --ink-2:#5C5048; --accent:#B8402B; --hair:rgba(42,37,34,.12); }
.dark .ch-paper { --muted:#A39C93; --page:#1E2433; --surface:#283048; --raised:#283048; --ink:#F4EBDC; --ink-2:#C4B9A6; --accent:#E8846A; --hair:rgba(244,235,220,.12); }
.ch-neon { --muted:#6E5C8F; --page:#F3E8FF; --surface:#FBF6FF; --raised:#FBF6FF; --ink:#1A0B33; --ink-2:#5B4780; --accent:#B00D85; --hair:rgba(26,11,51,.12); }
.dark .ch-neon { --muted:#6E5C8F; --page:#0B0221; --surface:#170833; --raised:#1C0B3D; --ink:#F5E9FF; --ink-2:#B9A3D9; --accent:#FF5CE1; --hair:rgba(245,233,255,.12); }
.ch-film { --muted:#6E6250; --page:#EDE3CC; --surface:#F4ECD8; --raised:#F4ECD8; --ink:#1B1712; --ink-2:#5E5242; --accent:#6B5A3E; --hair:rgba(27,23,18,.14); }
.dark .ch-film { --muted:#6E6250; --page:#0A0908; --surface:#171512; --raised:#1B1916; --ink:#ECE6D6; --ink-2:#B3A994; --accent:#D9A441; --hair:rgba(236,230,214,.12); }
.ch-effects { --muted:#6E665A; --page:#EFE7D6; --surface:#F7F1E4; --raised:#F7F1E4; --ink:#2A2620; --ink-2:#5F574B; --accent:#8A5A3B; --hair:rgba(42,38,32,.12); }
.dark .ch-effects { --muted:#6E665A; --page:#1C1A16; --surface:#26231E; --raised:#2A2721; --ink:#ECE3D0; --ink-2:#B9AE99; --accent:#D8A06A; --hair:rgba(236,227,208,.12); }
section.ch .kit-d-title { font-size: clamp(44px, 6vw, 84px); line-height: 1; letter-spacing: -.03em; }
.ch-film .g-kicker, .ch-film .kit-d-title { font-family: 'Newsreader Variable', Newsreader, Georgia, serif; }
.ch-film .kit-d-title { font-weight: 500; letter-spacing: .02em; }
.ch-paper .kit-d-title { font-weight: 850; letter-spacing: -.01em; }
.ch-neon .kit-d-title { text-transform: uppercase; letter-spacing: .08em; font-weight: 700; }
`;

const go = (id: ChapterId) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

/** A small live cue of each look, for the chapter index. */
function Glyph({ id }: { id: ChapterId }) {
  if (id === "fluid")
    return (
      <div className="g-glyph relative" style={{ background: "linear-gradient(135deg, color-mix(in srgb, var(--s2) 40%, var(--page)), color-mix(in srgb, var(--s3) 35%, var(--page)))" }}>
        <Pane level="thin" className="flex items-center gap-3 rounded-full px-3 py-2">
          <span className="text-[13px] font-semibold text-ink">Wi-Fi</span>
          <span className="relative h-[22px] w-[38px] rounded-full bg-accent"><span className="absolute right-[2px] top-[2px] h-[18px] w-[18px] rounded-full" style={{ background: "var(--raised)", boxShadow: "0 1px 3px rgba(0,0,0,.25)" }} /></span>
        </Pane>
      </div>
    );
  if (id === "paper")
    return (
      <div className="g-glyph" style={{ background: "#EFE6D2" }}>
        <div className="flex gap-1.5">
          <Cutout color="#E8553D" edge="cut" seed={4} depth={2} style={{ rotate: "-3deg" }}><span className="block text-[20px] font-extrabold" style={{ color: "#FBF7EE" }}>cut</span></Cutout>
          <Cutout color="#F2B33D" edge="torn" seed={9} depth={1} style={{ rotate: "2deg" }}><span className="block text-[20px] font-extrabold" style={{ color: "#2A2522" }}>out</span></Cutout>
        </div>
      </div>
    );
  if (id === "neon")
    return (
      <div className="g-glyph" style={{ background: "linear-gradient(#0B0221 55%, #3A0A5E)" }}>
        <NeonText color="#FF2BD6" style={{ fontSize: 26, color: "#FFE6FA" }}>Neon</NeonText>
      </div>
    );
  if (id === "film")
    return (
      <div className="g-glyph" style={{ background: "#0A0908" }}>
        <svg viewBox="0 0 160 92" width="160" height="92" aria-hidden>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={8 + i * 19} y="6" width="9" height="7" rx="1.5" fill="#2a2620" />)}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={8 + i * 19} y="79" width="9" height="7" rx="1.5" fill="#2a2620" />)}
          <rect x="40" y="20" width="80" height="52" fill="#d9d2c2" />
          <circle cx="80" cy="44" r="13" fill="#0A0908" /><path d="M80 34 V44 L87 48" stroke="#d9d2c2" strokeWidth="2" fill="none" />
        </svg>
      </div>
    );
  return (
    <div className="g-glyph" style={{ background: "#EFE7D6" }}>
      <Boil amount={1.2}>
        <svg viewBox="0 0 120 60" width="120" height="60" fill="none" stroke="#2A2620" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          <path d="M8 40 C24 14 40 14 52 34 S84 54 112 18" /><path d="M14 52 C40 46 80 56 108 48" strokeWidth="1.4" />
        </svg>
      </Boil>
    </div>
  );
}

function Bar() {
  return (
    <Pane level="thin" className="sticky top-0 z-40" style={{ boxShadow: "inset 0 -1px 0 var(--hair)" }}>
      <nav className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-2.5 md:px-10" aria-label="Chapters">
        <span className="text-[15px] font-semibold tracking-[-0.01em] text-ink">aurora/kit <span className="font-normal text-ink-2">elements</span></span>
        <div className="hidden items-center gap-1 lg:flex">
          {CHAPTERS.map((c) => <button key={c.id} type="button" onClick={() => go(c.id)} className="kit-focus rounded-full px-3 py-1.5 text-[14px] text-ink-2 hover:text-ink">{c.name}</button>)}
        </div>
        <StageSwitch />
      </nav>
    </Pane>
  );
}

function Hero() {
  return (
    <header className="mx-auto max-w-[1200px] px-4 pb-24 pt-16 md:px-10 md:pb-32 md:pt-28">
      <Stagger spring="gentle">
        <p className="g-kicker">aurora/kit · the style elements</p>
        <Display size="hero" className="mt-4 max-w-[13ch] text-ink">Five looks. Every part, live.</Display>
        <Display size="body" className="mt-5 max-w-[56ch] text-ink-2">Each chapter opens on a small scene in its style, then takes it apart: every element on its own, what it is for, and the props that made it. Flip the stage to see each one by day and by night.</Display>
      </Stagger>
      <ol className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {CHAPTERS.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => go(c.id)} className="g-ticket kit-focus h-full w-full">
              <Glyph id={c.id} />
              <span className="g-kicker">{c.n} · {c.parts} parts</span>
              <span className="mt-1.5 block text-[19px] font-semibold tracking-[-0.015em] text-ink">{c.name}</span>
              <span className="mt-1 block text-[14px] leading-[1.45] text-ink-2">{c.line}</span>
            </button>
          </li>
        ))}
      </ol>
    </header>
  );
}

export default function App() {
  return (
    <div className="g min-h-screen bg-page text-ink">
      <style>{CSS}</style>
      <Bar />
      <Hero />
      <Fluid />
      <Paper />
      <Neon />
      <Film />
      <Effects />
      <footer className="bg-page px-4 py-16 text-center text-[14px] text-ink-2">Every part above is imported from <code className="font-mono text-ink">aurora/kit</code>; the pictures are plain SVG.</footer>
    </div>
  );
}
