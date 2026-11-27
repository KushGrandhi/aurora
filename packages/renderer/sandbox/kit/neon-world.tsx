import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "motion/react";
import { AdditiveBlending, BackSide, BufferGeometry, Color, Float32BufferAttribute, Fog, ShaderMaterial, Vector2, Vector3, type Mesh } from "three";
import { mulberry32 } from "./effects.tsx";

// The low-poly neon world: the dusk sky with its banded sun, and the horizon grid racing toward it. Both follow the
// stage: night (deep violet void) on the dark stage, daylight vaporwave on the light one.

export const NEON_PALETTE = {
  dark: { top: "#0B0221", horizon: "#3A0A5E", haze: "#FF2975", hazeAmt: 0.18, floor: "#0B0221", sun: ["#FFD319", "#FF2975", "#8C1EFF"], stars: true, ridge: "#120327", tube: "#FF2BD6", tube2: "#00F0FF" },
  light: { top: "#F3E8FF", horizon: "#FFD6EC", haze: "#FF4F8B", hazeAmt: 0.12, floor: "#EEE4FF", sun: ["#FFB000", "#FF4F8B", "#A43BFF"], stars: false, ridge: "#C9B6E8", tube: "#D0109C", tube2: "#0093B0" },
} as const;
export type NeonPalette = (typeof NEON_PALETTE)["dark" | "light"];

/** The horizon colour: the violet horizon with the magenta haze over it. Sky, fog and the far floor all meet in it. */
export const hazeOf = (p: NeonPalette) => new Color(p.horizon).lerp(new Color(p.haze), p.hazeAmt);

/** True on the dark stage. Follows aurora's theme switch (the `dark` class on the frame's root). */
export function useDark(): boolean {
  const read = () => typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  const [dark, setDark] = useState(read);
  useEffect(() => {
    const mo = new MutationObserver(() => setDark(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    setDark(read());
    return () => mo.disconnect();
  }, []);
  return dark;
}

const lum = (c: Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

/**
 * A neon colour in HDR (linear, above 1), so Bloom at threshold 1 catches the neon and nothing else. `intensity` 0..2
 * scales it 2..6 times, and a colour too dark to reach the bloom threshold is pushed until it does, with the core
 * lightened toward white. On the light stage it is the colour as given, never above 1, so deep tubes stay deep.
 */
export function hdr(color: string | Color, intensity = 1, dark = true): Color {
  const k = Math.max(0, Math.min(2, intensity));
  const c = new Color(color);
  // light stage: the colour as given (0.9..1.1×), so a deep tube stays deep instead of clipping to a vivid one
  if (!dark) return c.multiplyScalar(Math.min(0.9 + 0.1 * k, 1 / Math.max(c.r, c.g, c.b, 1e-3)));
  c.lerp(new Color(1, 1, 1), 0.12);
  const target = 0.9 + 0.35 * k;
  const scale = Math.min(40, Math.max(2 + 2 * k, target / Math.max(lum(c), 1e-3)));
  return c.multiplyScalar(scale);
}

/** The sun's horizontal cuts, in disc units (y from 1 at the top to -1 at the bottom): 7 gaps from just above the
 * middle down, each wider than the one above, from 2% to 9% of the radius. */
export function sunGaps(n = 7): { y: number; h: number }[] {
  return Array.from({ length: n }, (_, i) => ({ y: +(0.42 - i * 0.17).toFixed(3), h: +(0.02 + (0.07 * i) / (n - 1)).toFixed(3) }));
}

/** The tube glow for type: a white core and three coloured layers. */
export const neonShadow = (c: string) => `0 0 2px #fff, 0 0 6px ${c}, 0 0 14px ${c}, 0 0 28px ${c}`;

const OUT = "\n#include <colorspace_fragment>\n";
const VERT = "varying vec3 vW; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";

const GRID_FRAG = `
uniform vec3 uLine, uFloor, uHaze, uCam; uniform float uFade, uOffset, uDraw, uDay; varying vec3 vW;
void main() {
  vec2 p = vec2(vW.x, vW.z - uOffset);
  vec2 aa = fwidth(p);
  vec2 f = abs(fract(p + 0.5) - 0.5);
  vec2 l = 1.0 - smoothstep(vec2(0.012), vec2(0.012) + aa * 1.3, f);
  float line = max(l.x, l.y) * (1.0 - smoothstep(0.22, 0.55, max(aa.x, aa.y)));
  float d = distance(vW.xz, uCam.xz);
  float far = smoothstep(uFade * 0.12, uFade, d);
  float drawn = smoothstep(0.0, 3.0, d - (1.0 - uDraw) * uFade);
  float near = 1.0 - smoothstep(0.0, uFade * 0.55, d);
  float k = line * (1.0 - far) * drawn * (0.3 + 0.7 * near);
  vec3 base = mix(uFloor, uHaze, far);
  // night: light added on the dark floor (near lines bloom); day: a deep line laid over the pale floor
  vec3 col = mix(base + uLine * k, mix(base, uLine, min(1.0, k * 1.4)), uDay);
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}`;

/**
 * A perspective grid floor racing to a low horizon: magenta lines that brighten toward the camera (near ones bloom),
 * scroll toward the viewer and fade into the horizon haze by `fade` units. It draws in from the horizon on load, and
 * sets the scene's fog to the same haze so distant scenery melts into it. Static under reduced motion.
 */
export function NeonGrid({ color, fade = 40, y = 0 }: { color?: string; fade?: number; y?: number }) {
  const dark = useDark();
  const reduced = useReducedMotion();
  const scene = useThree((s) => s.scene);
  const p = NEON_PALETTE[dark ? "dark" : "light"];
  const mat = useMemo(() => new ShaderMaterial({
    uniforms: { uLine: { value: new Color() }, uFloor: { value: new Color() }, uHaze: { value: new Color() }, uCam: { value: new Vector3() }, uFade: { value: 40 }, uOffset: { value: 0 }, uDraw: { value: 0 }, uDay: { value: 0 } },
    vertexShader: VERT, fragmentShader: GRID_FRAG, toneMapped: false,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useEffect(() => {
    const u = mat.uniforms;
    if (dark) u.uLine.value.copy(hdr(color ?? p.tube, 0.2, true));
    else u.uLine.value.set(color ?? p.tube);
    u.uDay.value = dark ? 0 : 1;
    u.uFloor.value.set(p.floor);
    u.uHaze.value.copy(hazeOf(p));
    u.uFade.value = fade;
    const before = scene.fog;
    scene.fog = new Fog(hazeOf(p), fade * 0.5, fade * 2);
    return () => void (scene.fog = before);
  }, [mat, color, dark, fade, scene, p]);
  useFrame(({ camera }, dt) => {
    const u = mat.uniforms;
    u.uCam.value.copy(camera.position);
    if (reduced) { u.uDraw.value = 1; return; }
    u.uDraw.value = Math.min(1, u.uDraw.value + dt / 0.8);
    u.uOffset.value = (u.uOffset.value + dt * 0.75) % 1;
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, y, 0]} material={mat} userData={{ kitBackdrop: true }} frustumCulled={false}>
      <planeGeometry args={[240, 240, 1, 1]} />
    </mesh>
  );
}

const SKY_FRAG = `
uniform vec3 uTop, uHorizon, uHaze; varying vec3 vW;
void main() {
  float h = normalize(vW).y;
  vec3 col = mix(uHaze, uHorizon, smoothstep(0.0, 0.08, h));
  col = mix(col, uTop, smoothstep(0.05, 0.5, h));
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}`;

const SUN_FRAG = `
uniform vec3 uA, uB, uC; uniform vec2 uGaps[7]; varying vec2 vUv;
void main() {
  vec2 q = vUv * 2.0 - 1.0;
  float t = vUv.y;
  vec3 col = mix(uC, uB, smoothstep(0.1, 0.55, t));
  col = mix(col, uA, smoothstep(0.55, 0.95, t));
  float aa = fwidth(q.y) * 1.2, a = 1.0 - smoothstep(1.0 - fwidth(length(q)) * 1.5, 1.0, length(q));
  for (int i = 0; i < 7; i++) a *= smoothstep(uGaps[i].y * 0.5 - aa, uGaps[i].y * 0.5 + aa, abs(q.y - uGaps[i].x));
  if (a < 0.01) discard;
  gl_FragColor = vec4(col, a);
  ${OUT}
}`;

const GLOW_FRAG = `uniform vec3 uColor; uniform float uA; varying vec2 vUv; void main() { float r = length(vUv * 2.0 - 1.0); gl_FragColor = vec4(uColor, uA * pow(max(0.0, 1.0 - r), 2.2)); ${OUT} }`;

/**
 * The dusk sky and the banded sun on the horizon: a vertical gradient from near-black violet to a magenta haze,
 * sparse stars, and a big yellow-to-violet disc cut by horizontal gaps that widen toward the bottom, half sunk
 * below the horizon. It rises a little on load (not under reduced motion). `size` scales the sun.
 */
export function SynthSun({ size = 1, y = 0 }: { size?: number; y?: number }) {
  const dark = useDark();
  const reduced = useReducedMotion();
  const p = NEON_PALETTE[dark ? "dark" : "light"];
  const sun = useRef<Mesh>(null);
  const R = 13 * size;
  const mats = useMemo(() => ({
    sky: new ShaderMaterial({ uniforms: { uTop: { value: new Color() }, uHorizon: { value: new Color() }, uHaze: { value: new Color() } }, vertexShader: VERT, fragmentShader: SKY_FRAG, side: BackSide, depthWrite: false, toneMapped: false }),
    sun: new ShaderMaterial({ uniforms: { uA: { value: new Color() }, uB: { value: new Color() }, uC: { value: new Color() }, uGaps: { value: sunGaps().map((g) => new Vector2(g.y, g.h)) } }, vertexShader: VERT, fragmentShader: SUN_FRAG, transparent: true, toneMapped: false }),
    glow: new ShaderMaterial({ uniforms: { uColor: { value: new Color() }, uA: { value: 0.5 } }, vertexShader: VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }),
  }), []);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  useEffect(() => {
    mats.sky.uniforms.uTop.value.set(p.top);
    mats.sky.uniforms.uHorizon.value.set(p.horizon);
    mats.sky.uniforms.uHaze.value.copy(hazeOf(p));
    p.sun.forEach((c, i) => mats.sun.uniforms[["uA", "uB", "uC"][i]].value.set(c));
    mats.glow.uniforms.uColor.value.set(p.sun[1]);
    mats.glow.uniforms.uA.value = dark ? 0.45 : 0.3;
  }, [mats, p, dark]);
  const stars = useMemo(() => {
    const r = mulberry32(11), pos: number[] = [];
    for (let i = 0; i < 110; i++) {
      const az = Math.PI * (0.15 + r() * 0.7) + Math.PI, el = 0.07 + Math.pow(r(), 1.6) * 1.1;
      pos.push(Math.cos(az) * Math.cos(el) * 150, Math.sin(el) * 150, Math.sin(az) * Math.cos(el) * 150);
    }
    return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(pos, 3));
  }, []);
  useEffect(() => () => stars.dispose(), [stars]);
  const born = useRef<number>();
  useFrame(({ clock }) => {
    if (!sun.current) return;
    born.current ??= clock.elapsedTime;
    const k = reduced ? 1 : Math.min(1, (clock.elapsedTime - born.current) / 1.4);
    sun.current.position.y = y + R * 0.18 - R * 0.1 * (1 - k * (2 - k)); // eases up by a tenth of its radius
  });
  return (
    <group userData={{ kitBackdrop: true }}>
      <mesh material={mats.sky} renderOrder={-2} frustumCulled={false}><sphereGeometry args={[160, 32, 16]} /></mesh>
      {p.stars && <points geometry={stars} renderOrder={-1}><pointsMaterial size={1.6} sizeAttenuation={false} color="#F5E9FF" transparent opacity={0.75} fog={false} depthWrite={false} /></points>}
      <mesh position={[0, y + R * 0.15, -112]} material={mats.glow} renderOrder={-1}><planeGeometry args={[R * 4, R * 3.2]} /></mesh>
      <mesh ref={sun} position={[0, y + R * 0.08, -110]} material={mats.sun}><circleGeometry args={[R, 96]} /></mesh>
    </group>
  );
}
