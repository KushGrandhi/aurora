// Fluid-interface presets and gesture maths (after Apple's fluid interface values). Pure: no React.

export const SPRINGS = {
  default: { type: "spring", bounce: 0, duration: 0.4 },
  momentum: { type: "spring", bounce: 0.2, duration: 0.4 },
  snappy: { type: "spring", bounce: 0, duration: 0.25 },
  gentle: { type: "spring", bounce: 0, duration: 0.6 },
} as const;

// Projected travel (px) for a release velocity (px/s), using a per-millisecond decay factor.
export function project(velocity: number, decel = 0.998): number {
  return (velocity / 1000) * (decel / (1 - decel));
}

// Dampens an overshoot past a bound; the result keeps the overshoot's sign.
export function rubberband(overshoot: number, dim: number, c = 0.55): number {
  const sign = Math.sign(overshoot);
  return (sign * Math.abs(overshoot) * dim * c) / (dim + c * Math.abs(overshoot));
}

// Velocity expressed relative to the distance still to travel to the target.
export function relativeVelocity(v: number, current: number, target: number): number {
  if (target === current) return 0;
  return v / (target - current);
}

// The snap point closest to value.
export function nearest(points: number[], value: number): number {
  return points.reduce((best, p) => (Math.abs(p - value) < Math.abs(best - value) ? p : best));
}

// The same spring as a duration/bounce preset, in stiffness/damping form (mass 1, damping ratio = 1 - bounce).
// motion ignores `velocity` on duration-based springs, so use this wherever release velocity must carry over.
export function physical(s: { duration: number; bounce: number }) {
  return { type: "spring" as const, stiffness: (2 * Math.PI / s.duration) ** 2, damping: (4 * Math.PI * (1 - s.bounce)) / s.duration, mass: 1 };
}
