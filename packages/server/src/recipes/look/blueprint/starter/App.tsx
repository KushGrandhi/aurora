import { Surface } from "aurora/kit";
import Body from "./Body";

// Blueprint: a drafting sheet on deep blue, its grid behind everything, a hairline frame, the form's layout
// on the sheet, and a title block in the bottom corner like an engineering drawing.
const SHEET = { name: "General arrangement", number: "A-101", scale: "Not to scale", drawn: "Drafting office" };
const NOTE = "All dimensions in metres unless noted. Read with the schedule of parts.";

export default function App() {
  const cell = "border-l border-line px-3 py-2 first:border-l-0";
  return (
    <div className="relative min-h-screen bg-page font-body text-ink">
      <Surface kind="blueprint" scrim="all" />
      <div className="relative p-3 md:p-5">
        <div className="min-h-[calc(100vh-2.5rem)] border border-line">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2 font-mono text-xs uppercase tracking-[0.2em] text-ink-2">
            <span>Sheet {SHEET.number}</span>
            <span className="text-accent">{SHEET.name}</span>
          </div>
          <main>
            <Body />
          </main>
          <footer className="flex flex-col gap-4 border-t border-line p-4 md:flex-row md:items-end md:justify-between">
            <p className="max-w-md font-mono text-xs leading-relaxed text-muted">{NOTE}</p>
            <dl className="grid grid-cols-2 border border-line font-mono text-xs uppercase tracking-[0.12em] sm:grid-cols-4">
              <div className={cell}><dt className="text-muted">Title</dt><dd className="mt-1 text-ink">{SHEET.name}</dd></div>
              <div className={cell}><dt className="text-muted">Sheet</dt><dd className="mt-1 text-ink">{SHEET.number}</dd></div>
              <div className={cell}><dt className="text-muted">Scale</dt><dd className="mt-1 text-ink">{SHEET.scale}</dd></div>
              <div className={cell}><dt className="text-muted">Drawn</dt><dd className="mt-1 text-ink">{SHEET.drawn}</dd></div>
            </dl>
          </footer>
        </div>
      </div>
    </div>
  );
}
