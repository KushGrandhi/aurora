import { useState } from "react";
import { Materialize, Press, Reveal, Stagger } from "aurora/kit";

// Landing skeleton: one promise, the product doing its job, proof, what it does, how, doubts answered, ask again.
// Every word is in CONTENT; the mockup is built from tokens, so the page sits in any look.
const CONTENT = {
  name: "Fieldnote",
  promise: "Notes that find you when you need them.",
  sub: "Write once. Fieldnote brings the right note back the moment you open the meeting, the place or the project it belongs to.",
  action: "Start writing free",
  proof: [{ value: "38,000", label: "teams writing daily" }, { value: "4.8", label: "average rating" }, { value: "2 s", label: "from open to the right note" }],
  features: [
    { title: "Resurfaces on its own", text: "Open a calendar event and its notes from last time are already there." },
    { title: "Works offline", text: "Every note lives on your device first and syncs when you're back online." },
    { title: "Shared without the noise", text: "Share one page, not a whole workspace. People see what you meant them to." },
  ],
  steps: ["Write a note anywhere", "Tag it with a person, place or project", "Open that context and it's there"],
  faq: [
    { q: "Is there a free plan?", a: "Yes. Personal use is free with unlimited notes; teams pay per member." },
    { q: "Can I import my notes?", a: "From plain text, Markdown and most note apps, in one step." },
    { q: "Where is my data stored?", a: "On your devices, and encrypted in our cloud only if you turn sync on." },
  ],
  closing: "Your next meeting already has notes waiting.",
};

function Mockup() {
  return (
    <div className="rounded-2xl bg-surface p-4 shadow-card ring-1 ring-hair" aria-label="the app showing a note resurfaced for a meeting">
      <div className="flex items-center gap-1.5 pb-3"><span className="h-2.5 w-2.5 rounded-full bg-line" /><span className="h-2.5 w-2.5 rounded-full bg-line" /><span className="h-2.5 w-2.5 rounded-full bg-line" /></div>
      <div className="rounded-xl bg-raised p-4 ring-1 ring-hair">
        <p className="text-xs text-muted">Thursday · Design review</p>
        <p className="mt-1 font-display text-lg text-ink">Last time with Priya</p>
        <ul className="mt-3 space-y-2 text-sm text-ink-2">
          <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />Move the export button to the toolbar</li>
          <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-line" />Check contrast on the dark theme</li>
          <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-line" />Send the onboarding draft by Friday</li>
        </ul>
      </div>
    </div>
  );
}

function Cta() {
  return <Press><button type="button" onClick={() => (window as { aurora?: { send?: (n: string, p: unknown) => void } }).aurora?.send?.("chose", { action: "start" })} className="rounded-full bg-accent px-6 py-3 font-semibold text-white">{CONTENT.action}</button></Press>;
}

export default function Body() {
  const [open, setOpen] = useState<number | null>(0);
  const c = CONTENT;
  return (
    <div className="font-body">
      <nav className="sticky top-0 z-10 border-b border-hair bg-page/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 md:px-10">
          <span className="font-display text-lg text-ink">{c.name}</span>
          <button type="button" onClick={() => document.getElementById("start")?.scrollIntoView({ behavior: "smooth" })} className="text-sm text-accent">{c.action}</button>
        </div>
      </nav>

      <header className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:px-10 md:py-24">
        <div>
          <Stagger spring="gentle">
            <h1 className="font-display text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] tracking-[-0.02em] text-ink">{c.promise}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-2">{c.sub}</p>
            <div className="mt-8"><Cta /></div>
          </Stagger>
        </div>
        <Reveal delay={0.2} spring="gentle"><Mockup /></Reveal>
      </header>

      <section className="border-y border-hair">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-8 sm:grid-cols-3 md:px-10">
          {c.proof.map((p) => <div key={p.label}><p className="font-display text-3xl tabular-nums text-ink">{p.value}</p><p className="text-sm text-muted">{p.label}</p></div>)}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 md:px-10 md:py-24">
        <div className="grid gap-10 md:grid-cols-3">
          {c.features.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.08}>
              <p className="font-display text-5xl text-accent tabular-nums">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-3 font-display text-2xl text-ink">{f.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-2">{f.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-surface">
        <ol className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-3 md:px-10">
          {c.steps.map((s, i) => <li key={s} className="flex gap-4"><span className="font-display text-2xl text-muted tabular-nums">{i + 1}</span><span className="text-lg text-ink">{s}</span></li>)}
        </ol>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-16 md:px-10">
        {c.faq.map((f, i) => (
          <div key={f.q} className="border-b border-hair">
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between py-4 text-left text-lg text-ink">
              {f.q}<span className="text-muted" aria-hidden>{open === i ? "−" : "+"}</span>
            </button>
            <Materialize show={open === i}><p className="pb-4 leading-relaxed text-ink-2">{f.a}</p></Materialize>
          </div>
        ))}
      </section>

      <section id="start" className="mx-auto max-w-6xl px-5 py-20 text-center md:px-10">
        <h2 className="mx-auto max-w-3xl font-display text-4xl leading-tight tracking-[-0.02em] text-ink md:text-6xl">{c.closing}</h2>
        <div className="mt-8 flex justify-center"><Cta /></div>
      </section>
    </div>
  );
}
