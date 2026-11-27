// Chapter 03, Neon: "Night Drive" as the opening scene, then a bench that shows one 3D part at a time.
import { useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "motion/react";
import { CatmullRomCurve3, PlaneGeometry, Vector3, type Group } from "three";
import { Bloom, LowPoly, Neon as Tube, NeonGrid, NeonText, Panel, Scene, Segmented, Stage, SynthSun, Toon } from "aurora/kit";
import { Chapter, Code, Near } from "./Gallery";

// Night on the dark stage, daylight vaporwave on the light one (deep tubes by day).
const CSS = `
.ch-neon { --nd-tube1:#D0109C; --nd-tube2:#0093B0; --nd-scrim:rgba(243,232,255,.72); --nd-facet:#C9B6E8; --nd-ridge:#B79FE0; }
.dark .ch-neon { --nd-tube1:#FF2BD6; --nd-tube2:#00F0FF; --nd-scrim:rgba(11,2,33,.66); --nd-facet:#3D1A6E; --nd-ridge:#120327; }
.nd-glass { background: var(--nd-scrim); backdrop-filter: blur(10px); border: 1px solid color-mix(in srgb, var(--nd-tube1) 40%, transparent); border-radius: 4px; }
.nd-label { font: 600 12px/1.3 var(--aurora-mono); letter-spacing: .18em; text-transform: uppercase; color: var(--ink-2); }
.nd-pick { text-align: left; border-radius: 4px; padding: 16px 18px; border: 1px solid transparent; cursor: pointer; width: 100%; }
.nd-pick[aria-pressed=true] { border-color: color-mix(in srgb, var(--nd-tube1) 55%, transparent); background: var(--nd-scrim); box-shadow: 0 0 18px color-mix(in srgb, var(--nd-tube1) 22%, transparent); }
`;
// three.js materials take colours, not CSS variables: read the chapter's (the chapter remounts when the stage flips)
const css = (name: string) => getComputedStyle(document.querySelector(".ch-neon") ?? document.documentElement).getPropertyValue(name).trim() || "#ff2bd6";

/** Faceted mountains with a neon tube along the crest. Scenery, so it is marked `backdrop`. */
function Mountains({ z, seed, tube }: { z: number; seed: number; tube: string }) {
  const { geo, crest } = useMemo(() => {
    let s = seed;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const X = 36, Z = 5, W = 76, D = 12, MID = 2;
    const peaks = Array.from({ length: 7 }, () => { const c = (r() * 2 - 1) * 36; return { c, h: (2.5 + r() * 4) * (Math.abs(c) < 9 ? 0.5 : c < 0 ? 0.55 : 0.8), w: 6 + r() * 8 }; });
    const profile = Array.from({ length: X + 1 }, (_, i) => { const x = -W / 2 + (i / X) * W; return Math.max(0.3, ...peaks.map((p) => p.h * (1 - Math.abs(x - p.c) / p.w))) + r() * 0.4; });
    const g = new PlaneGeometry(W, D, X, Z).rotateX(-Math.PI / 2);
    const pos = g.getAttribute("position");
    const ridge: Vector3[] = [];
    for (let v = 0; v < pos.count; v++) {
      const i = v % (X + 1), j = Math.floor(v / (X + 1));
      const f = Math.max(0, 1 - Math.abs(j - MID) / (Z - MID + 0.6));
      const h = j === Z ? 0 : profile[i] * f ** 1.2 + (r() - 0.5) * 1.4 * f;
      pos.setY(v, h);
      if (j === MID) ridge.push(new Vector3(pos.getX(v), h + 0.02, pos.getZ(v)));
    }
    g.computeVertexNormals();
    return { geo: g, crest: new CatmullRomCurve3(ridge, false, "catmullrom", 0) };
  }, [seed]);
  return (
    <LowPoly backdrop>
      <group position={[0, 0, z]}>
        <mesh geometry={geo}><Toon color={css("--nd-ridge")} steps={4} /></mesh>
        <mesh><tubeGeometry args={[crest, 400, 0.05, 6, false]} /><Tube color={tube} intensity={0.9} /></mesh>
      </group>
    </LowPoly>
  );
}

/** A faceted crystal ringed by two tubes, hovering and turning slowly. */
function Crystal({ at, scale = 1, jitter = 0.08, rings = true }: { at?: [number, number, number]; scale?: number; jitter?: number; rings?: boolean }) {
  const g = useRef<Group>(null);
  const narrow = useThree((s) => s.size.width < s.size.height);
  const [x, y, z] = at ?? (narrow ? [0, 1.25, -1] : [2.7, 1.2, 0]);
  const still = useReducedMotion();
  useFrame(({ clock }, dt) => {
    if (!g.current || still) return; // held still when the reader asks for less motion
    g.current.rotation.y += dt * 0.2;
    g.current.position.y = y + Math.sin(clock.elapsedTime * 0.3 * Math.PI * 2) * 0.1;
  });
  return (
    <group ref={g} position={[x, y, z]} scale={(narrow && !at ? 0.8 : 1) * scale}>
      <LowPoly jitter={jitter}>
        <mesh scale={[0.75, 1.1, 0.75]}><icosahedronGeometry args={[1, 0]} /><Toon color={css("--nd-facet")} steps={3} /></mesh>
      </LowPoly>
      {rings && <>
        <mesh rotation={[Math.PI / 2.3, 0, 0]}><torusGeometry args={[1.2, 0.03, 8, 96]} /><Tube color={css("--nd-tube1")} /></mesh>
        <mesh rotation={[Math.PI / 1.8, 0.4, 0]}><torusGeometry args={[1.45, 0.022, 8, 96]} /><Tube color={css("--nd-tube2")} intensity={0.8} /></mesh>
      </>}
    </group>
  );
}

function Pylons({ tube }: { tube: string }) {
  return (
    <>
      {[-8, -14, -20, -26].flatMap((z) => [-3.2, 3.2].map((x) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <LowPoly><mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.12, 0.2, 1.4, 6]} /><Toon color={css("--nd-facet")} steps={3} /></mesh></LowPoly>
          <mesh position={[0, 1.45, 0]}><octahedronGeometry args={[0.13, 0]} /><Tube color={tube} intensity={1.2} /></mesh>
        </group>
      )))}
    </>
  );
}

function World() {
  const t1 = css("--nd-tube1"), t2 = css("--nd-tube2");
  return (
    <>
      <SynthSun /><NeonGrid color={t1} fade={42} /><Mountains z={-32} seed={7} tube={t2} /><Pylons tube={t2} /><Crystal />
      <pointLight position={[-4, 3, 2]} color={t1} intensity={18} /><Bloom />
    </>
  );
}

function Vignette() {
  return (
    <Near minHeight="100vh">
      <Stage scene={<Scene camera={[0, 1.6, 9]} target={[0, 1, 0]} autoRotate={false} shadows={false}><World /></Scene>}>
        <Panel at="top-left" className="max-w-[min(30rem,calc(100%-4rem))]">
          <div className="nd-label">New album · out Friday</div>
          <NeonText as="h3" color="var(--nd-tube1)" style={{ fontSize: "clamp(44px, 7vw, 88px)", lineHeight: 0.95, margin: "10px 0 0" }}>Night drive</NeonText>
        </Panel>
        <Panel at="bottom-left" className="nd-glass max-w-[min(25rem,calc(100%-4rem))] p-5">
          <p className="m-0 text-[16px] leading-[1.55] text-ink">Twelve tracks for the long road home. Synths, drum machines and a city that never quite goes dark.</p>
          <p className="nd-label mt-3">12 tracks · 54 min</p>
        </Panel>
      </Stage>
    </Near>
  );
}

type Part = "SynthSun" | "NeonGrid" | "Neon" | "Bloom" | "Toon" | "LowPoly";
const PARTS: { name: Part; purpose: string; code: string }[] = [
  { name: "SynthSun", purpose: "The dusk sky and a big banded sun half sunk in the horizon; it rises a little on load.", code: `<SynthSun size={1} />` },
  { name: "NeonGrid", purpose: "The horizon floor: lines brighten toward you, scroll in, and fade into the haze.", code: `<NeonGrid color="#FF2BD6" fade={40} />` },
  { name: "Neon", purpose: "A glowing tube or edge for rings, crests and outlines. Keep it thin.", code: `<mesh>\n  <torusGeometry args={[1.2, 0.03, 8, 96]} />\n  <Neon color="#00F0FF" intensity={1} />\n</mesh>` },
  { name: "Bloom", purpose: "The glow, once per scene. Only neon blooms; a cheaper halo on slow devices and by day.", code: `<Scene …>…<Bloom strength={1.4} /></Scene>` },
  { name: "Toon", purpose: "Cel shading in flat bands, one tone per facet: the material beside the tubes.", code: `<mesh><sphereGeometry /><Toon color="#3D1A6E" steps={3} /></mesh>` },
  { name: "LowPoly", purpose: "Flat-shades every mesh inside so you can count its faces; jitter roughens them.", code: `<LowPoly jitter={0.08}>\n  <mesh><icosahedronGeometry args={[1, 0]} />…</mesh>\n</LowPoly>` },
];

function Rings() {
  return (
    <group position={[0, 1.3, 0]} rotation={[0.5, 0, 0]}>
      <mesh><torusGeometry args={[1.5, 0.04, 8, 120]} /><Tube color={css("--nd-tube1")} /></mesh>
      <mesh rotation={[0, 0, 0.6]}><torusGeometry args={[1.05, 0.03, 8, 120]} /><Tube color={css("--nd-tube2")} intensity={0.8} /></mesh>
    </group>
  );
}

function Spin({ children }: { children: ReactNode }) {
  const g = useRef<Group>(null);
  const still = useReducedMotion();
  useFrame((_, dt) => { if (g.current && !still) g.current.rotation.y += dt * 0.35; });
  return <group ref={g} position={[0, 1.3, 0]}>{children}</group>;
}

/** Shrinks the objects on a tall, narrow bench (a phone) so they stay in frame. */
function Fit({ children }: { children: ReactNode }) {
  const k = useThree((s) => Math.min(1, s.size.width / s.size.height / 1.05));
  return <group position={[0, 1.3 * (1 - k), 0]} scale={k}>{children}</group>;
}

/** One part at a time, on its own, in a scene of its own. */
function Bench({ part, bloom }: { part: Part; bloom: boolean }) {
  const t1 = css("--nd-tube1");
  return (
    <Scene camera={[0, 1.6, 7]} target={[0, 1.2, 0]} autoRotate={false} shadows={false}>
      {part === "SynthSun" && <SynthSun />}
      {part === "NeonGrid" && <NeonGrid color={t1} fade={30} />}
      <Fit>
        {(part === "Neon" || part === "Bloom") && <Rings />}
        {part === "Toon" && <Spin><mesh><torusKnotGeometry args={[0.85, 0.28, 72, 9]} /><Toon color={css("--nd-facet")} steps={3} /></mesh></Spin>}
        {part === "LowPoly" && <Crystal at={[0, 1.2, 0]} scale={1.5} jitter={0.12} rings={false} />}
      </Fit>
      {(part === "Toon" || part === "LowPoly") && <pointLight position={[-3, 3, 3]} intensity={30} color={t1} />}
      {(part !== "Bloom" || bloom) && <Bloom />}
    </Scene>
  );
}

function Workbench() {
  const [part, setPart] = useState<Part>("Neon");
  const [bloom, setBloom] = useState(true);
  return (
    <div className="mx-auto grid max-w-[1200px] gap-8 px-4 pb-24 pt-16 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:px-10 md:pb-32">
      <div className="md:sticky md:top-20 md:order-2 md:self-start">
        <div data-bench className="relative overflow-hidden rounded-[4px] border" style={{ height: "clamp(340px, 50vw, 560px)", borderColor: "color-mix(in srgb, var(--nd-tube1) 35%, transparent)", background: "linear-gradient(var(--page), var(--raised))" }}>
          <Near minHeight="100%"><div className="absolute inset-0"><Bench part={part} bloom={bloom} /></div></Near>
          <div className="nd-label absolute left-3 right-3 top-3">On the bench · {part}<span className="max-md:hidden"> · pick a part to swap it</span></div>
          {part === "Bloom" && <div className="absolute bottom-3 left-3"><Segmented label="Bloom" value={bloom ? "on" : "off"} onChange={(x) => setBloom(x === "on")} options={[{ value: "on", label: "Bloom on" }, { value: "off", label: "Off" }]} /></div>}
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-3 md:order-1">
        {PARTS.map((p) => (
          <div key={p.name} data-specimen={p.name}>
            <button type="button" aria-pressed={part === p.name} onClick={() => setPart(p.name)} className="nd-pick kit-focus">
              <span className="g-name block text-ink">{p.name}</span>
              <span className="mt-1 block text-[15px] leading-[1.5] text-ink-2">{p.purpose}</span>
            </button>
            {part === p.name && <div className="px-1"><Code text={p.code} /></div>}
          </div>
        ))}
        <div data-specimen="NeonText" className="mt-6">
          <div className="nd-glass grid min-h-[150px] place-items-center p-6"><NeonText color="var(--nd-tube1)" style={{ fontSize: "clamp(34px, 5vw, 52px)" }}>Tonight</NeonText></div>
          <h3 className="g-name mt-5 text-ink">NeonText</h3>
          <p className="mt-1 text-[15px] leading-[1.5] text-ink-2">One headline that glows like a tube; by day its ink deepens so it still reads. Body text stays crisp.</p>
          <Code text={`<NeonText as="h1" color="#FF2BD6">Night drive</NeonText>`} />
        </div>
      </div>
    </div>
  );
}

export default function Neon() {
  return (
    <Chapter id="neon">
      <style>{CSS}</style>
      <Vignette />
      <Workbench />
    </Chapter>
  );
}
