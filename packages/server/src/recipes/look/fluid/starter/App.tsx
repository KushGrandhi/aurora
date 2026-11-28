import { useState } from "react";
import { Card, Display, Press, Sheet, Surface } from "aurora/kit";
import Body from "./Body";

// Fluid: the calm default. A soft mesh field behind the top of the page, the form's layout over it, a material card at
// the foot whose button raises a sheet for the details. One accent for what you can press; springs on every touch.
const ABOUT = { title: "About this page", text: "What it shows, where the numbers come from and when they were last updated." };
const FOOTER = { line: "Figures as of today. Sources and method are under About.", action: "About" };

export default function App() {
  const [about, setAbout] = useState(false);
  return (
    <div className="relative min-h-screen bg-page font-body text-ink">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[720px]">
        <Surface kind="mesh" />
      </div>
      <div className="relative">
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
