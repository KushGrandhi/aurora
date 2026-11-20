import Body from "./Body";

// Seismograph: a black phosphor screen, scanlines over everything (they never catch the pointer), a status header
// in uppercase mono with a blinking cursor, the form's layout on the screen, and a status line at the bottom.
const STATION = { system: "Field station", location: "Sector 7", status: "Live" };
const FOOTER = "Signal nominal. Readings refresh as they arrive.";

const CSS = `
.scan{background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 1px,transparent 1px 3px)}
.glow{filter:drop-shadow(0 0 4px var(--accent))}
@keyframes blink{50%{opacity:0}}
.cursor{animation:blink 1.1s steps(1) infinite}
@media (prefers-reduced-motion: reduce){.cursor{animation:none}}
`;

export default function App() {
  return (
    <div className="relative min-h-screen bg-page font-body text-ink">
      <style>{CSS}</style>
      <div className="scan pointer-events-none fixed inset-0 z-20" aria-hidden />
      <header className="mx-auto max-w-6xl px-5 pt-6 md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color-mix(in_oklab,var(--accent),transparent_70%)] pb-3 text-xs uppercase tracking-[0.3em] text-muted">
          <span>{STATION.system} // {STATION.location}</span>
          <span className="glow text-accent">● {STATION.status}<span className="cursor">_</span></span>
        </div>
      </header>
      <main className="relative">
        <Body />
      </main>
      <footer className="mx-auto max-w-6xl px-5 pb-10 md:px-10">
        <p className="border-t border-[color-mix(in_oklab,var(--accent),transparent_70%)] pt-3 text-xs uppercase tracking-[0.2em] text-muted">&gt; {FOOTER}</p>
      </footer>
    </div>
  );
}
