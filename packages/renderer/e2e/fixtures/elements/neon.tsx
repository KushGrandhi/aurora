// Demo design for the low-poly neon elements: "Night Drive", a synthwave landing page built from kit parts
// (SynthSun, NeonGrid, LowPoly, Toon, Neon, Bloom, NeonText). elements.spec.ts renders it and saves screenshots.
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CatmullRomCurve3, PlaneGeometry, Vector3, type Group } from "three";
import { Bloom, LowPoly, Neon, NeonGrid, NeonText, Panel, Scene, Stage, SynthSun, Toon } from "aurora/kit";

// Night by default, daylight vaporwave on the light stage (the reference's two palettes).
const CSS = `
:root { --nd-tube1:#D0109C; --nd-tube2:#0093B0; --nd-ink:#1A0B33; --nd-ink2:#5B4780; --nd-scrim:rgba(243,232,255,.72); --nd-facet:#C9B6E8; --nd-ridge:#B79FE0; }
.dark { --nd-tube1:#FF2BD6; --nd-tube2:#00F0FF; --nd-ink:#F5E9FF; --nd-ink2:#B9A3D9; --nd-scrim:rgba(11,2,33,.66); --nd-facet:#3D1A6E; --nd-ridge:#120327; }
.nd { font-family: var(--aurora-body); color: var(--nd-ink); }
.nd-glass { background: var(--nd-scrim); backdrop-filter: blur(10px); border: 1px solid color-mix(in srgb, var(--nd-tube1) 40%, transparent); border-radius: 4px; }
.nd-label { font-family: var(--aurora-mono, ui-monospace); font-size: 12px; letter-spacing: .18em; text-transform: uppercase; color: var(--nd-ink2); }
.nd-cta { font: 600 14px/1 var(--aurora-body); letter-spacing: .12em; text-transform: uppercase; padding: 14px 20px; border-radius: 3px; color: var(--nd-ink); background: transparent; border: 1px solid var(--nd-tube2); box-shadow: 0 0 10px color-mix(in srgb, var(--nd-tube2) 45%, transparent), inset 0 0 10px color-mix(in srgb, var(--nd-tube2) 30%, transparent); cursor: pointer; }
.nd-cta:active { scale: .97; }
`;

const css = (name: string) => (typeof document === "undefined" ? "#ff2bd6" : getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#ff2bd6");

/** Faceted mountains: a coarse terrain strip whose middle row is the ridge, flat-shaded in cel bands, with a neon
 * tube along the crest. Scenery, so it is marked `backdrop`. */
function Mountains({ z, seed, tube }: { z: number; seed: number; tube: string }) {
  const { geo, crest } = useMemo(() => {
    let s = seed;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const X = 36, Z = 5, W = 76, D = 12, MID = 2;
    const peaks = Array.from({ length: 7 }, () => { const c = (r() * 2 - 1) * 36; return { c, h: (2.5 + r() * 4) * (Math.abs(c) < 9 ? 0.5 : c < 0 ? 0.55 : 0.8), w: 6 + r() * 8 }; });
    const profile = Array.from({ length: X + 1 }, (_, i) => {
      const x = -W / 2 + (i / X) * W;
      return Math.max(0.3, ...peaks.map((p) => p.h * (1 - Math.abs(x - p.c) / p.w))) + r() * 0.4;
    });
    const g = new PlaneGeometry(W, D, X, Z).rotateX(-Math.PI / 2);
    const pos = g.getAttribute("position");
    const ridge: Vector3[] = [];
    for (let v = 0; v < pos.count; v++) {
      const i = v % (X + 1), j = Math.floor(v / (X + 1)); // j = 0 is the back row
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
        <mesh>
          <tubeGeometry args={[crest, 400, 0.05, 6, false]} />
          <Neon color={tube} intensity={0.9} />
        </mesh>
      </group>
    </LowPoly>
  );
}

/** The hero: a faceted crystal that hovers and turns slowly, ringed by two neon tubes. */
function Crystal({ t1, t2 }: { t1: string; t2: string }) {
  const g = useRef<Group>(null);
  const narrow = useThree((s) => s.size.width < s.size.height);
  const [x, y, z] = narrow ? [0, 1.25, -1] : [2.7, 1.2, 0];
  useFrame(({ clock }, dt) => {
    if (!g.current) return;
    g.current.rotation.y += dt * 0.2;
    g.current.position.y = y + Math.sin(clock.elapsedTime * 0.3 * Math.PI * 2) * 0.1;
  });
  return (
    <group ref={g} position={[x, y, z]} scale={narrow ? 0.8 : 1}>
      <LowPoly jitter={0.08}>
        <mesh scale={[0.75, 1.1, 0.75]}>
          <icosahedronGeometry args={[1, 0]} />
          <Toon color={css("--nd-facet")} steps={3} />
        </mesh>
      </LowPoly>
      <mesh rotation={[Math.PI / 2.3, 0, 0]}>
        <torusGeometry args={[1.2, 0.03, 8, 96]} />
        <Neon color={t1} />
      </mesh>
      <mesh rotation={[Math.PI / 1.8, 0.4, 0]}>
        <torusGeometry args={[1.45, 0.022, 8, 96]} />
        <Neon color={t2} intensity={0.8} />
      </mesh>
    </group>
  );
}

/** Pylons along the road: dark low-poly posts, each with a neon cap. */
function Pylons({ tube }: { tube: string }) {
  const at = [-8, -14, -20, -26];
  return (
    <>
      {at.flatMap((z) => [-3.2, 3.2].map((x) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <LowPoly>
            <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.12, 0.2, 1.4, 6]} /><Toon color={css("--nd-facet")} steps={3} /></mesh>
          </LowPoly>
          <mesh position={[0, 1.45, 0]}><octahedronGeometry args={[0.13, 0]} /><Neon color={tube} intensity={1.2} /></mesh>
        </group>
      )))}
    </>
  );
}

function World() {
  const t1 = css("--nd-tube1"), t2 = css("--nd-tube2");
  return (
    <>
      <SynthSun />
      <NeonGrid color={t1} fade={42} />
      <Mountains z={-32} seed={7} tube={t2} />
      <Pylons tube={t2} />
      <Crystal t1={t1} t2={t2} />
      <pointLight position={[-4, 3, 2]} color={t1} intensity={18} />
      <Bloom />
    </>
  );
}

const FEATURES = [
  { k: "01", title: "Ninety minutes, no stops", body: "One continuous mix, sequenced like a drive out of the city: streetlights, then motorway, then nothing but the horizon." },
  { k: "02", title: "Recorded on real tape", body: "Analogue synths through a 1984 four-track. The hiss is part of the road noise." },
  { k: "03", title: "Plays at 2 a.m. best", body: "Lights off, volume up. Every track is mastered to sit under an open window." },
];

export default function App() {
  return (
    <div className="nd">
      <style>{CSS}</style>
      <Stage scene={<Scene camera={[0, 1.6, 9]} target={[0, 1.0, 0]} autoRotate={false} shadows={false}><World /></Scene>}>
        <Panel at="top-left" className="max-w-[min(30rem,calc(100%-4rem))]">
          <div className="nd-label">New album · out Friday</div>
          <NeonText as="h1" color="var(--nd-tube1)" style={{ fontSize: "clamp(44px, 7vw, 88px)", lineHeight: 0.95, margin: "10px 0 0" }}>NIGHT DRIVE</NeonText>
        </Panel>
        <Panel at="bottom-left" className="nd-glass max-w-[min(25rem,calc(100%-4rem))] p-5">
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55 }}>Twelve tracks for the long road home. Synths, drum machines and a city that never quite goes dark, pressed on neon-pink vinyl.</p>
          <div style={{ display: "flex", gap: 12, marginTop: 16, flexWrap: "wrap" }}>
            <button id="listen" className="nd-cta">Listen now</button>
            <span className="nd-label" style={{ alignSelf: "center" }}>12 tracks · 54 min</span>
          </div>
        </Panel>
      </Stage>
      <section style={{ padding: "56px clamp(16px, 5vw, 72px) 72px", display: "grid", gap: 20, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))" }}>
        {FEATURES.map((f) => (
          <div key={f.k} className="nd-glass" style={{ padding: "20px 22px" }}>
            <div className="nd-label">{f.k}</div>
            <h3 style={{ margin: "8px 0 6px", fontSize: 20, fontFamily: "var(--aurora-display)", letterSpacing: ".04em" }}>{f.title}</h3>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: "var(--nd-ink2)" }}>{f.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
