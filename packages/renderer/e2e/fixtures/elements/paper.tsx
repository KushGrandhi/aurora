// Demo design for the Paper elements: "From seed to tree", a cut-paper explainer built from kit parts (Cutout,
// PaperStack, Pin, paper Surface). elements.spec.ts renders it and saves screenshots for a visual check.
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Cutout, PaperStack, Pin, Surface } from "aurora/kit";

// The craft palette: kraft ground by day, night card after dark (the reference's values).
const CSS = `
:root { --pc-ground:#EFE6D2; --pc-paper:#FBF7EE; --pc-ink:#2A2522; --pc-tomato:#E8553D; --pc-mustard:#F2B33D; --pc-teal:#2E7D6B; --pc-indigo:#2B3A67; --pc-leaf:#7FA349; --pc-sky:#BCD8D2; --pc-skin:#EFB48A; --pc-sun:#F2B33D; --pc-bark:#8A5A3B; --pc-on-teal:#FBF7EE; }
.dark { --pc-ground:#1E2433; --pc-paper:#F4EBDC; --pc-ink:#2A2522; --pc-tomato:#D9573F; --pc-mustard:#E8A33D; --pc-teal:#6FA8A0; --pc-indigo:#3B4C86; --pc-leaf:#7E9F52; --pc-sky:#28304A; --pc-skin:#E0A378; --pc-sun:#F4EBDC; --pc-bark:#9A6A48; --pc-on-teal:#2A2522; }
.pc-star { display: none; } .dark .pc-star { display: block; }
@media (max-width: 560px) { .pc-tree { scale: 0.62; transform-origin: 96% 64%; } }
.pc-title { font-family: var(--aurora-display); font-weight: 800; font-variation-settings: "SOFT" 100, "WONK" 1; letter-spacing: 0.005em; line-height: 1; font-size: clamp(38px, 7vw, 84px); }
.pc-body { font-family: var(--aurora-body); color: var(--pc-ink); }
`;

const v = (n: string) => `var(--pc-${n})`;
const abs = (s: CSSProperties): CSSProperties => ({ position: "absolute", ...s });

function Word({ children, color, ink, seed, tilt }: { children: string; color: string; ink: string; seed: number; tilt: number }) {
  return (
    <Cutout color={color} edge="cut" seed={seed} depth={2} style={{ rotate: `${tilt}deg`, ["--kit-cut-pad" as string]: "0.08em 0.22em 0.14em" }}>
      <span className="pc-title" style={{ color: ink, display: "block" }}>{children}</span>
    </Cutout>
  );
}

/** The gardener: a cut-paper puppet whose limbs swing on brads. */
function Gardener({ wave }: { wave: number }) {
  const [beat, setBeat] = useState(0);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (!hover || matchMedia("(prefers-reduced-motion: reduce)").matches) { setBeat(0); return; }
    const id = setInterval(() => setBeat((b) => (b ? 0 : 1)), 340);
    return () => clearInterval(id);
  }, [hover]);
  const arm = -128 + wave + (beat ? 22 : 0);
  const limb = (color: string, seed: number, w: number, h: number, hand?: boolean): ReactNode => (
    <Cutout color={color} edge="cut" seed={seed} depth={1} style={abs({ left: -w / 2, top: -w / 2, width: w, height: h })}>
      {hand && <Pin at={["50%", "92%"]}><Cutout color={v("skin")} edge="cut" shape="round" seed={seed + 1} depth={1} style={abs({ left: -11, top: -8, width: 22, height: 22 })} /></Pin>}
    </Cutout>
  );
  return (
    <div onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} style={abs({ left: "16%", bottom: "13%", width: 74, height: 100 })}>
      <Cutout color={v("tomato")} edge="cut" seed={31} depth={3} jitter style={{ width: 74, height: 100 }}>
        <Pin at={["28%", "94%"]} angle={6}>{limb(v("indigo"), 41, 22, 78)}</Pin>
        <Pin at={["72%", "94%"]} angle={-5}>{limb(v("indigo"), 43, 22, 78)}</Pin>
        <Pin at={["14%", "14%"]} angle={26}>{limb(v("mustard"), 45, 20, 66, true)}</Pin>
        <Pin at={["86%", "14%"]} angle={arm}>{limb(v("mustard"), 47, 20, 66, true)}</Pin>
        <Pin at={["50%", "2%"]}>
          <Cutout color={v("skin")} edge="cut" shape="round" seed={51} depth={1} style={abs({ left: -27, top: -54, width: 54, height: 58 })} />
          <Cutout color={v("mustard")} edge="cut" seed={53} depth={1} style={abs({ left: -34, top: -62, width: 68, height: 14, rotate: "-6deg" })} />
          <Cutout color={v("mustard")} edge="cut" shape="round" seed={55} depth={1} style={abs({ left: -18, top: -80, width: 36, height: 30 })} />
        </Pin>
      </Cutout>
    </div>
  );
}

function Scene({ wave }: { wave: number }) {
  return (
    <PaperStack parallax="pointer" style={{ height: "clamp(580px, 52vw, 640px)", overflowX: "clip" }}>
      <Cutout color={v("sky")} edge="deckle" seed={2} depth={0} style={abs({ inset: "10px 10px 14% 10px", height: "auto" })} />
      {[[8, 30, 1], [21, 52, 2], [44, 18, 3], [58, 40, 4], [70, 12, 5], [93, 22, 6]].map(([x, y, k]) => (
        <Cutout key={k} className="pc-star" color={v("mustard")} edge="cut" shape="round" seed={90 + k} depth={1} style={abs({ left: `${x}%`, top: `${y}%`, width: 12, height: 12, ["--kit-cut-pad" as string]: "0" })} />
      ))}
      <Cutout color={v("sun")} edge="torn" shape="round" seed={5} depth={1} style={abs({ right: "12%", top: "9%", width: "clamp(80px, 11vw, 132px)", aspectRatio: "1" })} />
      <Cutout color={v("paper")} edge="torn" seed={6} depth={1} style={abs({ right: "26%", top: "24%", width: 150, height: 34, rotate: "-3deg" })} />
      <Cutout color={v("paper")} edge="torn" seed={7} depth={1} style={abs({ right: "4%", top: "33%", width: 110, height: 26, rotate: "2deg" })} />
      <Cutout color={v("indigo")} edge="torn" seed={8} depth={1} style={abs({ left: "-12%", width: "128%", top: "50%", height: "30%", rotate: "-4deg" })} />
      {/* the tree the page is about, on the far hill (above it, below the near hill) */}
      <div className="pc-tree" style={abs({ inset: 0, zIndex: 1, pointerEvents: "none" })}>
        <Cutout color={v("bark")} edge="cut" seed={12} depth={2} style={abs({ right: "21%", bottom: "30%", width: 26, height: 150, rotate: "2deg" })} />
        <Cutout color={v("leaf")} edge="torn" shape="round" seed={13} depth={2} style={abs({ right: "13%", bottom: "46%", width: 170, height: 140 })} />
        <Cutout color={v("teal")} edge="torn" shape="round" seed={14} depth={2} style={abs({ right: "20%", bottom: "54%", width: 130, height: 110 })} />
      </div>
      <Cutout color={v("teal")} edge="torn" seed={9} depth={2} style={abs({ left: "-10%", width: "120%", top: "63%", height: "24%", rotate: "2.5deg" })} />
      <Cutout color={v("leaf")} edge="torn" seed={10} depth={3} style={abs({ left: "-10%", width: "120%", top: "78%", height: "20%", rotate: "-1.5deg" })} />
      {/* the seedling at the gardener's feet */}
      <Cutout color={v("leaf")} edge="cut" seed={15} depth={3} style={abs({ left: "calc(16% + 116px)", bottom: "13%", width: 6, height: 46 })} />
      <Cutout color={v("teal")} edge="cut" shape="round" seed={16} depth={3} style={abs({ left: "calc(16% + 92px)", bottom: "calc(13% + 36px)", width: 30, height: 16, rotate: "-20deg" })} />
      <Cutout color={v("leaf")} edge="cut" shape="round" seed={17} depth={3} style={abs({ left: "calc(16% + 120px)", bottom: "calc(13% + 40px)", width: 32, height: 16, rotate: "16deg" })} />
      <Gardener wave={wave} />
      {/* the title, cut word by word, and its label */}
      <div style={abs({ left: "clamp(24px, 6vw, 88px)", top: "clamp(28px, 7%, 64px)", right: 24, zIndex: 4 })}>
        <h1 style={{ display: "flex", flexWrap: "wrap", gap: "10px 14px", margin: 0, maxWidth: 640 }} aria-label="From seed to tree">
          <Word color={v("tomato")} ink="#FBF7EE" seed={21} tilt={-2}>From</Word>
          <Word color={v("mustard")} ink="#2A2522" seed={22} tilt={1.5}>seed</Word>
          <Word color={v("paper")} ink="#2A2522" seed={23} tilt={-1}>to</Word>
          <Word color={v("teal")} ink={v("on-teal")} seed={24} tilt={2}>tree</Word>
        </h1>
        <Cutout color={v("paper")} edge="torn" seed={25} depth={2} style={{ marginTop: 18, maxWidth: 380, rotate: "-0.8deg" }}>
          <p className="pc-body" style={{ margin: 0, fontSize: 16, lineHeight: 1.45 }}>How one acorn becomes an oak, told in four seasons of cut paper.</p>
        </Cutout>
      </div>
    </PaperStack>
  );
}

const STEPS = [
  { n: "1", title: "Sleep", body: "All winter the acorn waits under the leaves, its food packed tight inside.", color: "indigo", ink: "#FBF7EE" },
  { n: "2", title: "Crack", body: "Spring rain softens the shell. A root pushes out and turns down.", color: "tomato", ink: "#FBF7EE" },
  { n: "3", title: "Reach", body: "A shoot climbs toward the light and opens its first two leaves.", color: "mustard", ink: "#2A2522" },
  { n: "4", title: "Grow", body: "Every year adds a ring of wood. In eighty years, acorns of its own.", color: "teal", ink: "#FBF7EE" },
];

export default function App() {
  const [wave, setWave] = useState(0);
  return (
    <Surface kind="paper" style={{ minHeight: "100%", background: v("ground") }}>
      <style>{CSS}</style>
      <Scene wave={wave} />
      <div className="pc-body" style={{ display: "grid", gap: 28, padding: "0 clamp(16px, 5vw, 72px) 56px", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", marginTop: -28, position: "relative", zIndex: 5 }}>
        <Cutout color={v("paper")} edge="torn" seed={61} depth={2} style={{ rotate: "-0.6deg", alignSelf: "start", ["--kit-cut-pad" as string]: "26px 28px 30px" }}>
          <h2 style={{ fontFamily: "var(--aurora-display)", fontWeight: 800, fontSize: 30, lineHeight: 1.1, margin: "0 0 12px", color: v("ink") }}>What a seed needs</h2>
          <p style={{ margin: "0 0 12px", fontSize: 17, lineHeight: 1.55 }}>An acorn carries its first meal with it. Until it has leaves, everything it builds comes from that store, so it needs only three things from outside: water to wake it, cold to tell it winter has passed, and soil soft enough for a root.</p>
          <p style={{ margin: 0, fontSize: 17, lineHeight: 1.55 }}>Most acorns never get the chance. Jays and squirrels bury thousands and forget a few, and those forgotten ones are the forest's next trees.</p>
          <Cutout color={v("mustard")} edge="deckle" seed={62} depth={1} style={{ marginTop: 20, rotate: "0.8deg", ["--kit-cut-pad" as string]: "10px 14px" }}>
            <label style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 12px", fontSize: 15, fontWeight: 700, color: "#2A2522" }}>
              Wave to the gardener
              <input id="wave" type="range" min={-25} max={25} value={wave} onChange={(e) => setWave(Number(e.target.value))} style={{ flex: "1 1 150px", accentColor: "#2A2522" }} />
            </label>
          </Cutout>
        </Cutout>
        <ol style={{ listStyle: "none", margin: 0, padding: "8px 0 0", display: "flex", flexDirection: "column" }}>
          {STEPS.map((s, i) => (
            <li key={s.n} style={{ marginTop: i ? -10 : 0, marginLeft: i % 2 ? 22 : 0, position: "relative", zIndex: STEPS.length - i }}>
              <Cutout color={v(s.color)} edge={i % 2 ? "cut" : "torn"} seed={70 + i} depth={2} style={{ rotate: `${i % 2 ? 0.9 : -0.7}deg`, ["--kit-cut-pad" as string]: "16px 20px 18px 66px" }}>
                <Cutout color={v("paper")} edge="cut" shape="round" seed={80 + i} depth={1} style={abs({ left: 14, top: 14, width: 38, height: 38, ["--kit-cut-pad" as string]: "0" })}>
                  <span style={{ display: "grid", placeItems: "center", height: 38, fontFamily: "var(--aurora-display)", fontWeight: 800, fontSize: 20, color: "#2A2522" }}>{s.n}</span>
                </Cutout>
                <div style={{ color: s.ink }}>
                  <div style={{ fontFamily: "var(--aurora-display)", fontWeight: 800, fontSize: 22, lineHeight: 1.1 }}>{s.title}</div>
                  <div style={{ fontSize: 15, lineHeight: 1.45, marginTop: 4 }}>{s.body}</div>
                </div>
              </Cutout>
            </li>
          ))}
        </ol>
      </div>
    </Surface>
  );
}
