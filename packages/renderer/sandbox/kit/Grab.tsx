import { useEffect, useRef, type ReactNode } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { animate, useReducedMotion, type AnimationPlaybackControls } from "motion/react";
import type { Clock } from "./controls.tsx";
import { SPRINGS, physical, project } from "./fluid.ts";
import { velocityTracker } from "./fluid-parts.tsx";

/**
 * Makes a part something the reader can take hold of: drag it sideways (or up and down with `axis="y"`) and time
 * moves with it, so turning the crank by hand turns the whole engine. `rate` is clock units per pixel. While held,
 * the scene stops orbiting and the animation pauses; letting go resumes it. `momentum` (opt-in): on release time
 * coasts on by the throw's projected travel and settles on a momentum spring before resuming. Under
 * prefers-reduced-motion there is no coast: letting go resumes at once, as without momentum.
 */
export function Grab({ clock, rate = 1, axis = "x", momentum = false, children }: { clock: Clock; rate?: number; axis?: "x" | "y"; momentum?: boolean; children: ReactNode }) {
  const controls = useThree((s) => s.controls) as { enabled: boolean } | null;
  const held = useRef<{ from: number; start: number; wasPlaying: boolean } | undefined>();
  const coast = useRef<{ anim: AnimationPlaybackControls; wasPlaying: boolean } | undefined>();
  const track = useRef(velocityTracker());
  const reduced = useReducedMotion() ?? false;
  useEffect(() => () => coast.current?.anim.stop(), []);
  const pos = (e: { clientX: number; clientY: number }) => (axis === "x" ? e.clientX : -e.clientY);
  const down = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    (e.target as Element | null)?.setPointerCapture?.(e.pointerId);
    let wasPlaying = clock.playing;
    if (coast.current) { coast.current.anim.stop(); wasPlaying = coast.current.wasPlaying; coast.current = undefined; }
    if (momentum) track.current.reset(pos(e));
    held.current = { from: pos(e), start: clock.ref.current, wasPlaying };
    clock.setPlaying(false);
    if (controls) controls.enabled = false;
    document.body.style.cursor = "grabbing";
  };
  const move = (e: ThreeEvent<PointerEvent>) => {
    if (!held.current) return;
    e.stopPropagation();
    if (momentum) track.current.add(pos(e));
    clock.seek(held.current.start + (pos(e) - held.current.from) * rate);
  };
  const up = () => {
    if (!held.current) return;
    const { wasPlaying } = held.current;
    const v = momentum && !reduced ? track.current.velocity() : 0;
    if (v !== 0) {
      const from = clock.ref.current;
      const anim = animate(from, from + project(v * rate), {
        ...physical(SPRINGS.momentum),
        velocity: v * rate, // clock units per second, carried into the spring
        onUpdate: (t) => clock.seek(t),
        onComplete: () => { coast.current = undefined; if (wasPlaying) clock.setPlaying(true); },
      });
      coast.current = { anim, wasPlaying };
    } else if (wasPlaying) clock.setPlaying(true);
    held.current = undefined;
    if (controls) controls.enabled = true;
    document.body.style.cursor = "";
  };
  return (
    <group onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onPointerOver={() => { if (!held.current) document.body.style.cursor = "grab"; }} onPointerOut={() => { if (!held.current) document.body.style.cursor = ""; }}>
      {children}
    </group>
  );
}
