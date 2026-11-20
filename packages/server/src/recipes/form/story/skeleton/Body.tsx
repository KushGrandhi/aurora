import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Reveal, useFluid } from "aurora/kit";
import { CONTENT } from "./content";

// Story skeleton: a hook, beats beside a visual that changes with the beat being read, and an ending.
// Every word and number is in CONTENT (content.ts); the layout uses tokens only, so it sits in any look.

/** Which beat is being read: the one nearest the middle of the screen. */
function useActive(count: number) {
  const refs = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.beat));
    }, { rootMargin: "-45% 0px -45% 0px" });
    refs.current.slice(0, count).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [count]);
  return { refs, active };
}

export default function Body() {
  const { beats, hook, ending } = CONTENT;
  const { refs, active } = useActive(beats.length);
  const { spring } = useFluid();
  const beat = beats[Math.max(0, Math.min(beats.length - 1, active))];

  return (
    <div className="font-body">
      <section className="mx-auto flex min-h-[85vh] max-w-6xl flex-col justify-center px-5 py-16 md:px-10">
        <Reveal>
          <p className="font-display text-[clamp(4rem,16vw,13rem)] leading-[0.85] tracking-[-0.02em] text-accent tabular-nums">{hook.number}</p>
        </Reveal>
        <Reveal delay={0.15}>
          <p className="mt-6 max-w-2xl text-xl leading-relaxed text-ink-2 md:text-2xl">{hook.line}</p>
        </Reveal>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:px-10">
        <div className="md:sticky md:top-0 md:flex md:h-screen md:items-center">
          <figure className="w-full" aria-label={beat.label}>
            <div className="relative mx-auto aspect-square w-full max-w-[420px]">
              <div className="absolute inset-0 rounded-full border border-hair" />
              <motion.div className="absolute inset-0 rounded-full bg-accent" style={{ opacity: 0.85 }} animate={{ scale: beat.value }} transition={spring("gentle")} />
            </div>
            <figcaption className="mt-4 text-center text-sm text-muted">{beat.label}</figcaption>
          </figure>
        </div>
        <div>
          {beats.map((b, i) => (
            <article key={b.title} ref={(el) => { refs.current[i] = el; }} data-beat={i} className="flex min-h-[80vh] flex-col justify-center py-10">
              <p className="text-sm text-muted tabular-nums">{String(i + 1).padStart(2, "0")} / {String(beats.length).padStart(2, "0")}</p>
              <h2 className={`mt-2 font-display text-3xl leading-tight tracking-[-0.02em] md:text-4xl ${i === active ? "text-ink" : "text-muted"}`}>{b.title}</h2>
              <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-2">{b.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto flex min-h-[70vh] max-w-6xl flex-col justify-center px-5 py-16 md:px-10">
        <Reveal>
          <h2 className="font-display text-[clamp(2.5rem,7vw,6rem)] leading-[0.95] tracking-[-0.02em] text-ink">{ending.line}</h2>
        </Reveal>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-2">{ending.note}</p>
      </section>
    </div>
  );
}
