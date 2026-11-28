import { useEffect, useState } from "react";
import { Film, Grain, Iris, Press, TitleCard } from "aurora/kit";
import Body from "./Body";

// Silent film: the theatre's bill, an opening intertitle that irises in on a projected 4:3 gate, the form's layout
// in the programme under one shared film grain, and an end card. Controls are plain projectionist buttons.
const BILL = { house: "The Lantern Theatre presents", note: "a picture in one reel, with piano accompaniment" };
const OPENING = "A true account, told in pictures and a few plain words.";
const ENDING = "The End";

export default function App() {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(true), []); // the iris opens on load; instant under reduced motion
  return (
    <div className="min-h-screen bg-page font-body text-ink">
      <Grain tone="mono" opacity={0.06} />
      <header className="mx-auto grid max-w-[760px] gap-5 px-4 pt-10 text-center">
        <p className="text-xs uppercase tracking-[0.32em] text-ink-2">{BILL.house}</p>
        <Film tint="sepia">
          <Iris open={open} at={["50%", "45%"]} onSettle={(o) => { if (!o) setOpen(true); }}>
            <TitleCard frame="deco">{OPENING}</TitleCard>
          </Iris>
        </Film>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <Press>
            <button type="button" onClick={() => setOpen(false)} className="kit-focus border border-[color-mix(in_srgb,var(--ink)_55%,transparent)] px-4 py-2.5 text-xs uppercase tracking-[0.22em] text-ink">
              ▸ Run it again
            </button>
          </Press>
          <p className="italic text-ink-2">{BILL.note}</p>
        </div>
      </header>
      <main>
        <Body />
      </main>
      <footer className="mx-auto max-w-[760px] px-4 pb-14 pt-6">
        <Film>
          <TitleCard frame="plain">{ENDING}</TitleCard>
        </Film>
      </footer>
    </div>
  );
}
