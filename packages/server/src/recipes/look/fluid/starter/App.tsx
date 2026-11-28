import { useState } from "react";
import { Card, Display, Pane, Press, Sheet, Surface } from "aurora/kit";
import Body from "./Body";

// Fluid: the calm default. A soft mesh field behind the top of the page, a material status pill, the form's layout over
// it, and a material card at the foot whose button raises a sheet. One accent for what you can press; springs on touch.
const STATUS = "Live · updated today";
const ABOUT = { title: "About this page", text: "What it shows, where the numbers come from and when they were last updated." };
const FOOTER = { line: "Figures as of today. Sources and method are under About.", action: "About" };
// palette.accent is the light stage's; the dark stage takes a lighter blue so text-page on the accent still reads
const DARK_ACCENT = "#0a84ff";

export default function App() {
  const [about, setAbout] = useState(false);
  return (
    <div className="relative min-h-screen bg-page font-body text-ink">
      <style>{`.dark { --accent: ${DARK_ACCENT}; }`}</style>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[720px]">
        <Surface kind="mesh" />
      </div>
      <div className="relative">
        <div className="mx-auto max-w-6xl px-5 pt-6 md:px-10">
          <Pane level="thin" className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5">
            <span aria-hidden className="h-2 w-2 rounded-full bg-good" />
            <Display size="caption" className="text-ink">{STATUS}</Display>
          </Pane>
        </div>
        <main>
          <Body />
        </main>
        <footer className="mx-auto max-w-6xl px-5 pb-12 pt-6 md:px-10">
          <Card className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
            <Display size="caption">{FOOTER.line}</Display>
            <Press>
              <button type="button" onClick={() => setAbout(true)} className="kit-focus rounded-full bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] px-4 py-1.5 text-[15px] font-semibold text-accent">
                {FOOTER.action}
              </button>
            </Press>
          </Card>
        </footer>
      </div>
      <Sheet open={about} onClose={() => setAbout(false)} detents={[0.5, 0.92]}>
        <div className="mx-auto flex max-w-[560px] flex-col gap-3 pt-1">
          <Display size="title" as="p">{ABOUT.title}</Display>
          <Display size="body">{ABOUT.text}</Display>
        </div>
      </Sheet>
    </div>
  );
}
