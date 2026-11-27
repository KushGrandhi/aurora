import { Component, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
// Bloom lives here and only here: designs use the kit part, never the library (it has no import-map entry).
import { EffectComposer, Bloom as PostBloom, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useReducedMotion } from "motion/react";
import { AdditiveBlending, Color, DataTexture, Mesh, NearestFilter, NormalBlending, RGBAFormat, ShaderMaterial, type BufferGeometry, type Group, type Material, type MeshBasicMaterial } from "three";
import { useToken } from "./tokens.ts";
import { mulberry32 } from "./effects.tsx";
import { SceneDpr } from "./Scene.tsx";
import { NeonGrid, SynthSun, hdr, useDark } from "./neon-world.tsx";
import { NeonStill } from "./neon-2d.tsx";

// Low-poly neon: emissive tubes that really glow (HDR colour + Bloom at threshold 1), cel-shaded facets, flat-shaded
// geometry. The world it sits in (NeonGrid, SynthSun) is in neon-world.tsx; the type and the no-WebGL still in neon-2d.tsx.

/** A colour prop that is either a CSS colour (`#FF2BD6`) or a kit token name (`--s1`). */
function useColor(color: string): Color {
  const token = useToken(color.startsWith("--") ? color : "--accent");
  return useMemo(() => (color.startsWith("--") ? token : new Color(color)), [color, token]);
}

/**
 * A glowing neon tube or edge. Use as a mesh child: `<mesh><tubeGeometry … /><Neon color="#FF2BD6" /></mesh>`.
 * It writes an HDR colour (2..6× by `intensity` 0..2, core lightened toward white), so with `<Bloom />` in the scene
 * only neon blooms. Tubes "strike" on mount: two or three quick flickers (not under reduced motion).
 */
export function Neon({ color, intensity = 1 }: { color: string; intensity?: number }) {
  const dark = useDark();
  const reduced = useReducedMotion();
  const base = useColor(color);
  const c = useMemo(() => hdr(base, intensity, dark), [base, intensity, dark]);
  const mat = useRef<MeshBasicMaterial>(null);
  const born = useRef<number>();
  const done = useRef(false);
  useEffect(() => void (mat.current && (mat.current.userData.kitNeon = `#${base.getHexString()}`)), [base]);
  useFrame(({ clock }) => {
    if (done.current || !mat.current) return;
    born.current ??= clock.elapsedTime;
    const t = clock.elapsedTime - born.current;
    if (reduced || t > 0.34) { mat.current.color.copy(c); done.current = true; return; }
    const on = t > 0.05 && !(t > 0.11 && t < 0.16) && !(t > 0.22 && t < 0.25);
    mat.current.color.copy(c).multiplyScalar(on ? 1 : 0.12);
  });
  useEffect(() => { done.current = false; }, [c]);
  return <meshBasicMaterial ref={mat} color={c} toneMapped={false} fog={false} />;
}

const ramps = new Map<number, DataTexture>();
const RAMP: Record<number, number[]> = { 2: [90, 255], 3: [55, 150, 255], 4: [45, 105, 175, 255] };
function ramp(steps: number): DataTexture {
  let t = ramps.get(steps);
  if (!t) {
    const v = RAMP[steps] ?? RAMP[3];
    t = new DataTexture(new Uint8Array(v.flatMap((x) => [x, x, x, 255])), v.length, 1, RGBAFormat);
    t.minFilter = t.magFilter = NearestFilter;
    t.needsUpdate = true;
    ramps.set(steps, t);
  }
  return t;
}

/** Cel shading in `steps` flat bands (2, 3 or 4), each facet one tone. For the dark faceted solids around the neon. */
export function Toon({ color, steps = 3 }: { color: string; steps?: 2 | 3 | 4 }) {
  const c = useColor(color);
  // flatShading is honoured by the toon shader though its type leaves it out
  return <meshToonMaterial color={c} gradientMap={ramp(steps)} {...({ flatShading: true } as object)} />;
}

const LIT = /^Mesh(Standard|Physical|Phong|Lambert|Toon|Matcap|Normal)Material$/;

/** Moves each vertex by a seeded amount keyed on where it is, so vertices shared between faces stay joined. */
function facet(g: BufferGeometry, amount: number) {
  const pos = g.getAttribute("position");
  if (!pos || g.userData.kitFacet === amount) return;
  const orig = (g.userData.kitFacetOrig ??= Float32Array.from(pos.array as Float32Array)) as Float32Array;
  for (let i = 0; i < pos.count; i++) {
    const x = orig[i * 3], y = orig[i * 3 + 1], z = orig[i * 3 + 2];
    const r = mulberry32((Math.round(x * 1000) * 73856093) ^ (Math.round(y * 1000) * 19349663) ^ (Math.round(z * 1000) * 83492791));
    pos.setXYZ(i, x + (r() * 2 - 1) * amount, y + (r() * 2 - 1) * amount, z + (r() * 2 - 1) * amount);
  }
  pos.needsUpdate = true;
  g.userData.kitFacet = amount;
  g.computeVertexNormals();
  g.computeBoundingSphere();
}

/**
 * Makes every mesh inside it low-poly: flat shading, so each triangle shows as one tone. `jitter` (units) also nudges
 * the vertices by a seeded amount, for rough terrain and rocks. Keep segment counts low (icosahedron detail 0–1,
 * cylinders 6–8 sides, terrain 24–48 segments). `backdrop` marks it as scenery (mountains on the horizon), so
 * aurora's check for panel text over the model ignores it.
 */
export function LowPoly({ children, jitter = 0, backdrop = false }: { children: ReactNode; jitter?: number; backdrop?: boolean }) {
  const ref = useRef<Group>(null);
  const tick = useRef(0);
  const apply = () => ref.current?.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh || m.userData.kitHalo) return;
    for (const mat of ([] as Material[]).concat(m.material)) {
      const f = mat as Material & { flatShading?: boolean };
      if (f.flatShading !== true && LIT.test(mat.type)) { f.flatShading = true; f.needsUpdate = true; }
    }
    if (jitter) facet(m.geometry, jitter);
  });
  useLayoutEffect(apply);
  useFrame(() => { if (++tick.current % 30 === 0) apply(); }); // picks up meshes and materials swapped in later
  return <group ref={ref} userData={backdrop ? { kitBackdrop: true } : undefined}>{children}</group>;
}

// ---- Bloom, and the halo fallback ---------------------------------------------------------------------------------

const HALO_VERT = "uniform float uW; varying float vF; void main() { vec4 mv = modelViewMatrix * vec4(position + normal * uW, 1.0); vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }";
const HALO_FRAG = "uniform vec3 uColor; uniform float uA; varying float vF; void main() { gl_FragColor = vec4(uColor, uA * pow(vF, 1.6));\n#include <colorspace_fragment>\n}";

/** Halo fallback: two soft shells around every Neon mesh (an inner hot one and a wide faint one), no post-processing. */
function Halos({ dark }: { dark: boolean }) {
  const scene = useThree((s) => s.scene);
  const shells = useRef(new Map<Mesh, Mesh[]>());
  const last = useRef(-1);
  useFrame(({ clock }) => {
    if (clock.elapsedTime - last.current < 0.5) return;
    last.current = clock.elapsedTime;
    const found: Mesh[] = [];
    scene.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh && !m.userData.kitHalo && (m.material as Material)?.userData?.kitNeon && !shells.current.has(m)) found.push(m);
    });
    for (const m of found) {
      const color = new Color((m.material as Material).userData.kitNeon);
      const list = ([[0.03, dark ? 0.55 : 0.35], [0.12, dark ? 0.22 : 0.14]] as const).map(([w, a]) => {
        const mat = new ShaderMaterial({ uniforms: { uW: { value: w }, uColor: { value: color }, uA: { value: a } }, vertexShader: HALO_VERT, fragmentShader: HALO_FRAG, transparent: true, depthWrite: false, toneMapped: false, blending: dark ? AdditiveBlending : NormalBlending });
        const s = new Mesh(m.geometry, mat);
        s.userData.kitHalo = true;
        s.renderOrder = 2;
        m.add(s);
        return s;
      });
      shells.current.set(m, list);
    }
  });
  useEffect(() => () => {
    for (const [m, list] of shells.current) for (const s of list) { m.remove(s); (s.material as Material).dispose(); }
    shells.current.clear();
  }, []);
  return null;
}

/** Catches a composer that fails to start (no float buffers, a lost context) so the scene keeps its halo glow. */
class Catch extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/**
 * Scene-level glow for Neon: put one inside `<Scene>`. Only HDR colours (Neon, the near grid lines) bloom; the
 * facets stay crisp. It caps the canvas at 1.5× pixel ratio while mounted, and if frames drop below about 45 fps
 * (or the composer cannot start) it swaps itself for a cheaper halo glow (`halo` forces that). The composer ends in
 * ACES tone mapping, the renderer's own, so metal, glass and paint look the same with or without Bloom. On the light
 * stage it always uses the halo: deep tubes with a coloured halo, never a white haze.
 */
export function Bloom({ strength = 1.4, halo: forceHalo = false }: { strength?: number; halo?: boolean }) {
  const dark = useDark();
  const [dropped, setDropped] = useState(false);
  const halo = forceHalo || dropped || !dark;
  const gl = useThree((s) => s.gl);
  const setDpr = useThree((s) => s.setDpr);
  const cap = useContext(SceneDpr);
  useEffect(() => {
    const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
    if (cap) { cap(1.5); return () => cap(2); }
    setDpr(Math.min(dpr, 1.5)); // a bare <Canvas>: cap it directly
    return () => setDpr(Math.min(dpr, 2));
  }, [cap, setDpr]);
  useEffect(() => {
    gl.domElement.dataset.kitBloom = halo ? "halo" : "composer";
    return () => void delete gl.domElement.dataset.kitBloom;
  }, [gl, halo]);
  if (halo) return <Halos key={String(dark)} dark={dark} />;
  return (
    <>
      <PerformanceMonitor bounds={() => [45, 1000]} onDecline={() => setDropped(true)} />
      <Catch onError={() => setDropped(true)}>
        <EffectComposer multisampling={0}>
          <PostBloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.3} intensity={strength} radius={0.7} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Catch>
    </>
  );
}
// Scene shows this picture instead of a notice when WebGL is off and a neon part is among its children.
for (const part of [Bloom, NeonGrid, SynthSun]) Object.assign(part, { kitStill: NeonStill });
