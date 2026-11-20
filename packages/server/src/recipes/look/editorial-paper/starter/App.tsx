import { Surface } from "aurora/kit";
import Body from "./Body";

// Editorial paper: warm paper, a masthead in small caps over hairline rules, the form's layout in the middle,
// and a colophon at the foot. The paper texture sits behind the page, so nothing clips sticky parts of the form.
const MASTHEAD = { section: "The Long Read", date: "Thursday edition" };
const COLOPHON = "Reporting and graphics by the data desk. Figures as published; sources listed at the end.";

export default function App() {
  return (
    <div className="relative min-h-screen bg-page font-body text-ink">
      <Surface kind="paper" />
      <div className="relative">
        <header className="mx-auto max-w-6xl px-5 pt-6 md:px-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink pb-2">
            <span className="font-display text-sm uppercase tracking-[0.18em]">{MASTHEAD.section}</span>
            <span className="text-sm italic text-ink-2">{MASTHEAD.date}</span>
          </div>
          <div className="mt-1 border-b border-hair" />
        </header>
        <main>
          <Body />
        </main>
        <footer className="mx-auto max-w-6xl px-5 pb-12 pt-8 md:px-10">
          <div className="border-t border-hair pt-4">
            <p className="max-w-2xl text-sm italic leading-relaxed text-muted">{COLOPHON}</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
