import { useThree } from "@react-three/fiber";
import { Bloom, LowPoly, Neon, NeonGrid, NeonText, Panel, Scene, Stage, SynthSun, Toon } from "aurora/kit";
import Body from "./Body";

// Low-poly neon: a dusk scene owns the opening (banded sun, a grid racing to the horizon, faceted ridges and a crystal
// ringed in tubes) with one glowing headline above the horizon; the form's layout follows on the night page.
const COVER = { kicker: "Out now", title: "Night drive", line: "Synths, drum machines and a city that never quite goes dark." };
const FOOTER = "Made after midnight. Best with headphones.";

const T = { pink: "#FF2BD6", cyan: "#00F0FF", facet: "#3D1A6E", ridge: "#120327" };
const PEAKS = [[-15, 3.4], [-10, 5], [-5.5, 2.6], [5.5, 3], [10, 5.4], [15.5, 3.8]];

function World() {
  const narrow = useThree((s) => s.size.width < s.size.height); // a phone: the crystal steps in and shrinks
  return (
    <>
      <SynthSun />
      <NeonGrid color={T.pink} fade={42} />
      <LowPoly backdrop jitter={0.2}>
        {PEAKS.map(([x, h]) => <mesh key={x} position={[x, h / 2, -30]}><coneGeometry args={[h * 1.5, h, 5]} /><Toon color={T.ridge} steps={3} /></mesh>)}
      </LowPoly>
      <group position={narrow ? [1.3, 0.9, 0] : [2.8, 1.3, 0]} scale={narrow ? 0.55 : 1}>
        <LowPoly jitter={0.08}><mesh scale={[0.75, 1.1, 0.75]}><icosahedronGeometry args={[1, 0]} /><Toon color={T.facet} steps={3} /></mesh></LowPoly>
        <mesh rotation={[Math.PI / 2.3, 0, 0]}><torusGeometry args={[1.2, 0.03, 8, 96]} /><Neon color={T.pink} /></mesh>
        <mesh rotation={[Math.PI / 1.8, 0.4, 0]}><torusGeometry args={[1.45, 0.022, 8, 96]} /><Neon color={T.cyan} intensity={0.8} /></mesh>
      </group>
      <pointLight position={[-4, 3, 2]} color={T.pink} intensity={18} />
      <Bloom />
    </>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-page font-body text-ink">
      <Stage scene={<Scene camera={[0, 1.6, 9]} target={[0, 1, 0]} autoRotate={false} shadows={false}><World /></Scene>}>
        <Panel at="top-left" className="max-w-[min(30rem,calc(100%-4rem))]">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink-2">{COVER.kicker}</p>
          <NeonText as="p" color={T.pink} style={{ fontSize: "clamp(44px, 7vw, 88px)", lineHeight: 0.95, margin: "10px 0 0" }}>{COVER.title}</NeonText>
        </Panel>
        <Panel at="bottom-left" className="max-w-[min(25rem,calc(100%-4rem))] rounded-[4px] border border-[color-mix(in_srgb,var(--accent)_40%,transparent)] bg-[rgba(11,2,33,.66)] p-5 backdrop-blur-md">
          <p className="m-0 text-[16px] leading-[1.55] text-ink">{COVER.line}</p>
        </Panel>
      </Stage>
      <main>
        <Body />
      </main>
      <footer className="mx-auto max-w-6xl px-5 pb-12 pt-6 md:px-10">
        <p className="border-t border-[color-mix(in_srgb,var(--accent)_40%,transparent)] pt-4 font-mono text-xs uppercase tracking-[0.18em] text-ink-2">{FOOTER}</p>
      </footer>
    </div>
  );
}
