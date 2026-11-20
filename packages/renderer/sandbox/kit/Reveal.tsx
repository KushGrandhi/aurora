import { Children, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { SPRINGS } from "./fluid.ts";

export const EASE = [0.22, 1, 0.36, 1] as const;

type SpringOpt = boolean | keyof typeof SPRINGS;

/**
 * Fades and lifts its content in once, on first show. `spring` (opt-in) swaps the tween for a fluid spring preset
 * (`true` = default) and, under reduced motion, shows the content in place at once.
 */
export function Reveal({ children, delay = 0, y = 12, spring }: { children: ReactNode; delay?: number; y?: number; spring?: SpringOpt }) {
  const reduced = useReducedMotion();
  if (spring) {
    const preset = SPRINGS[spring === true ? "default" : spring];
    return (
      <motion.div initial={reduced ? false : { opacity: 0, y }} animate={{ opacity: 1, y: 0 }} transition={{ ...preset, delay }}>
        {children}
      </motion.div>
    );
  }
  return (
    <motion.div initial={{ opacity: 0, y }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE, delay }}>
      {children}
    </motion.div>
  );
}

/** Reveals each child in turn, `gap` seconds apart: one orchestrated entrance instead of scattered motion. */
export function Stagger({ children, gap = 0.06, spring }: { children: ReactNode; gap?: number; spring?: SpringOpt }) {
  return <>{Children.toArray(children).map((c, i) => <Reveal key={i} delay={i * gap} spring={spring}>{c}</Reveal>)}</>;
}
