import { Children, Component, createContext, isValidElement, useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { BackSide, Box3, Vector3, type Group, type Mesh, type Object3D } from "three";

type Vec3 = [number, number, number];
export type SceneProps = { children: ReactNode; camera?: Vec3; target?: Vec3; autoRotate?: boolean; shadows?: boolean; className?: string };

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Lets a part inside the scene cap its pixel ratio (Bloom caps it at 1.5); the cap is lifted when it unmounts. */
export const SceneDpr = createContext<((max: number) => void) | null>(null);

/**
 * A picture to show instead of the no-WebGL notice: the first child part (searched through elements and fragments)
 * whose component carries a `kitStill`, e.g. the neon parts draw a still of a neon horizon.
 */
function stillOf(children: ReactNode, depth = 0): ComponentType | undefined {
  if (depth > 4) return undefined;
  for (const c of Children.toArray(children)) {
    if (!isValidElement(c)) continue;
    const still = typeof c.type === "string" ? undefined : (c.type as { kitStill?: ComponentType }).kitStill;
    if (still) return still;
    const inner = stillOf((c.props as { children?: ReactNode }).children, depth + 1);
    if (inner) return inner;
  }
  return undefined;
}

/**
 * The scene's bounding box without its backdrop (sky, sun, grid floor, scenery: anything marked
 * `userData.kitBackdrop`). Neon tubes count even inside a backdrop: a glowing crest across a headline is still in
 * the way of the text.
 */
const part = new Box3();
const isNeon = (o: Object3D) => !!((o as Mesh).material as { userData?: { kitNeon?: string } } | undefined)?.userData?.kitNeon;
function eachModelBox(root: Object3D, cb: (worldBox: Box3) => void) {
  root.updateWorldMatrix(true, true);
  const visit = (o: Object3D, backdrop: boolean) => {
    backdrop ||= !!o.userData.kitBackdrop;
    const g = (o as Mesh).geometry;
    const inst = o as Object3D & { isInstancedMesh?: boolean; boundingBox: Box3 | null; computeBoundingBox(): void };
    if (backdrop && !isNeon(o)) {
      // skip it, but look inside for tubes
    } else if (inst.isInstancedMesh) {
      if (!inst.boundingBox) inst.computeBoundingBox(); // once: instance layouts rarely move
      if (inst.boundingBox) cb(part.copy(inst.boundingBox).applyMatrix4(o.matrixWorld));
    } else if (g?.isBufferGeometry) {
      if (!g.boundingBox) g.computeBoundingBox();
      if (g.boundingBox) cb(part.copy(g.boundingBox).applyMatrix4(o.matrixWorld));
    }
    for (const c of o.children) visit(c, backdrop);
  };
  visit(root, false);
}
function modelBox(root: Object3D, box: Box3): Box3 {
  box.makeEmpty();
  eachModelBox(root, (b) => box.union(b));
  return box;
}

function Fallback({ error }: { error?: string }) {
  return (
    <div data-kit-fallback className="grid h-full min-h-40 w-full place-items-center rounded-2xl bg-surface p-6 text-center text-sm text-muted ring-1 ring-hair">
      {error ? `This 3D scene hit an error: ${error}` : "3D needs WebGL, which this browser has turned off."}
    </div>
  );
}

/** Keeps a crashing scene from blanking the page. The error still reaches aurora (React logs it), so it is reported. */
class Guard extends Component<{ children: ReactNode; still?: ComponentType }, { error?: string }> {
  state: { error?: string } = {};
  static getDerivedStateFromError(e: unknown) {
    return { error: String((e as Error)?.message ?? e) };
  }
  render() {
    if (this.state.error === undefined) return this.props.children;
    const Still = this.props.still;
    if (/webgl/i.test(this.state.error)) return Still ? <Still /> : <Fallback />;
    return <Fallback error={this.state.error} />;
  }
}

/** A soft studio built from light panels: metal and glass need something to reflect, and nothing is downloaded. */
function Studio() {
  return (
    <Environment resolution={256}>
      {/* a soft grey room behind the light panels, so metal never reflects pure black */}
      <mesh scale={40}>
        <sphereGeometry args={[1, 32, 16]} />
        <meshBasicMaterial color={[0.22, 0.22, 0.24]} side={BackSide} />
      </mesh>
      <Lightformer form="rect" intensity={4} position={[0, 6, 1]} rotation-x={Math.PI / 2} scale={[12, 4, 1]} />
      <Lightformer form="rect" intensity={2} position={[-7, 2, 2]} rotation-y={Math.PI / 2} scale={[4, 10, 1]} />
      <Lightformer form="rect" intensity={1.6} position={[7, 2, -2]} rotation-y={-Math.PI / 2} scale={[4, 10, 1]} />
      <Lightformer form="rect" intensity={1} position={[0, 1, 9]} scale={[10, 3, 1]} />
    </Environment>
  );
}

/** Measures the scene once it has drawn and lays the soft contact shadow just under its lowest point. */
function Floor({ of }: { of: React.RefObject<Group> }) {
  const [y, setY] = useState<number>();
  const frames = useRef(0);
  useFrame(() => {
    if (y !== undefined || !of.current || ++frames.current < 3) return;
    const box = modelBox(of.current, new Box3());
    setY(Number.isFinite(box.min.y) ? box.min.y - 0.02 : 0);
  });
  return y === undefined ? null : <ContactShadows position={[0, y, 0]} opacity={0.4} scale={24} blur={2.6} far={12} resolution={512} />;
}

/**
 * Where the model lands on screen, for aurora's design checks: the projected bounding box of everything in the scene,
 * in page pixels, written to the canvas as data-kit-model every half second. Checks use it to warn when panel text
 * sits on top of the model.
 */
function ModelRect({ of }: { of: React.RefObject<Group> }) {
  const { camera, gl, size } = useThree();
  const last = useRef(0);
  const v = useRef(new Vector3());
  useFrame(({ clock }) => {
    if (!of.current || clock.elapsedTime - last.current < 0.5) return;
    last.current = clock.elapsedTime;
    // each part is projected on its own and the screen rects joined: one world box around a near part and a far,
    // wide one (a crest on the horizon) would reach far above both on screen
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    eachModelBox(of.current, ({ min, max }) => {
      for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
        const p = v.current.set(x, y, z).project(camera);
        if (p.z > 1) continue; // behind the camera
        const px = ((p.x + 1) / 2) * size.width, py = ((1 - p.y) / 2) * size.height;
        l = Math.min(l, px); r = Math.max(r, px); t = Math.min(t, py); b = Math.max(b, py);
      }
    });
    if (!Number.isFinite(l)) return;
    const c = gl.domElement.getBoundingClientRect();
    gl.domElement.dataset.kitModel = [l + c.left, t + c.top, r + c.left, b + c.top].map(Math.round).join(",");
  });
  return null;
}

function Controls({ target, autoRotate }: { target: Vec3; autoRotate: boolean }) {
  const [spin, setSpin] = useState(autoRotate);
  const timer = useRef<number>();
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <OrbitControls
      makeDefault
      target={target}
      enableDamping
      dampingFactor={0.08}
      autoRotate={spin}
      autoRotateSpeed={0.6}
      minDistance={2}
      maxDistance={60}
      onStart={() => (clearTimeout(timer.current), setSpin(false))}
      onEnd={() => autoRotate && (timer.current = window.setTimeout(() => setSpin(true), 3000))}
    />
  );
}

/**
 * A lit, shadowed, orbitable 3D stage with aurora's look and no setup: studio reflections, a soft key light, a contact
 * shadow under whatever you put inside, and drag-to-turn. It fills its parent, so give the parent a height.
 */
export function Scene({ children, camera = [6, 4, 8], target = [0, 0, 0], autoRotate = true, shadows = true, className = "" }: SceneProps) {
  const [ok] = useState(hasWebGL);
  const [maxDpr, setMaxDpr] = useState(2);
  const cap = useCallback((max: number) => setMaxDpr(max), []);
  const group = useRef<Group>(null);
  const Still = stillOf(children);
  if (!ok) return Still ? <div data-kit-scene className={`relative h-full w-full ${className}`}><Still /></div> : <Fallback />;
  return (
    <div data-kit-scene className={`relative h-full w-full ${className}`}>
      <Guard still={Still}>
        <Canvas shadows={shadows} dpr={[1, maxDpr]} camera={{ position: camera, fov: 35 }} gl={{ antialias: true, alpha: true }} style={{ touchAction: "none" }}>
          <Studio />
          <ambientLight intensity={0.25} />
          <directionalLight castShadow={shadows} position={[5, 9, 6]} intensity={1.5} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}>
            <orthographicCamera attach="shadow-camera" args={[-8, 8, 8, -8, 0.5, 40]} />
          </directionalLight>
          <SceneDpr.Provider value={cap}>
            <group ref={group}>{children}</group>
          </SceneDpr.Provider>
          {shadows && <Floor of={group} />}
          <ModelRect of={group} />
          <Controls target={target} autoRotate={autoRotate} />
        </Canvas>
      </Guard>
    </div>
  );
}
