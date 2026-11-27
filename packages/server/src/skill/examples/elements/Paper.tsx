// Chapter 02, Paper: "From seed to tree" as the opening scene (a multiplane stack with a puppet), then each paper part.
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Cutout, PaperStack, Pin, Surface, edgePath } from "aurora/kit";
import { Chapter, Parts, Specimen } from "./Gallery";

// The craft palette: kraft by day, night card after dark. Set on the chapter, so only this chapter wears it.
const CSS = `
.ch-paper { --pc-paper:#FBF7EE; --pc-ink:#2A2522; --pc-tomato:#E8553D; --pc-mustard:#F2B33D; --pc-teal:#2E7D6B; --pc-indigo:#2B3A67; --pc-leaf:#7FA349; --pc-sky:#BCD8D2; --pc-skin:#EFB48A; --pc-sun:#F2B33D; --pc-bark:#8A5A3B; --pc-on-teal:#FBF7EE; }
.dark .ch-paper { --pc-paper:#F4EBDC; --pc-tomato:#D9573F; --pc-mustard:#E8A33D; --pc-teal:#6FA8A0; --pc-indigo:#3B4C86; --pc-leaf:#7E9F52; --pc-sky:#28304A; --pc-skin:#E0A378; --pc-sun:#F4EBDC; --pc-bark:#9A6A48; --pc-on-teal:#2A2522; }
.pc-star { display: none; } .dark .pc-star { display: block; }
@media (max-width: 560px) { .pc-tree { scale: 0.62; transform-origin: 96% 64%; } }
.pc-word { display: block; font: 850 clamp(36px, 6.4vw, 80px)/1 var(--aurora-display); letter-spacing: -.01em; }
.pc-label { font: 700 14px/1.2 var(--aurora-body); color: #2A2522; }
`;
const v = (n: string) => `var(--pc-${n})`;
const abs = (s: CSSProperties): CSSProperties => ({ position: "absolute", ...s });
const pad = (p: string) => ({ ["--kit-cut-pad" as string]: p });

function Word({ children, color, ink, seed, tilt }: { children: string; color: string; ink: string; seed: number; tilt: number }) {
  return <Cutout color={color} edge="cut" seed={seed} depth={2} style={{ rotate: `${tilt}deg`, ...pad("0.08em 0.22em 0.14em") }}><span className="pc-word" style={{ color: ink }}>{children}</span></Cutout>;
}

/** The gardener: a cut-paper puppet whose limbs swing on brads; hover makes the arm wave in held steps. */
function Gardener({ wave }: { wave: number }) {
  const [beat, setBeat] = useState(0);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (!hover || matchMedia("(prefers-reduced-motion: reduce)").matches) { setBeat(0); return; }
    const id = setInterval(() => setBeat((b) => (b ? 0 : 1)), 340);
    return () => clearInterval(id);
  }, [hover]);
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
        <Pin at={["86%", "14%"]} angle={-128 + wave + (beat ? 22 : 0)}>{limb(v("mustard"), 47, 20, 66, true)}</Pin>
        <Pin at={["50%", "2%"]}>
          <Cutout color={v("skin")} edge="cut" shape="round" seed={51} depth={1} style={abs({ left: -27, top: -54, width: 54, height: 58 })} />
          <Cutout color={v("mustard")} edge="cut" seed={53} depth={1} style={abs({ left: -34, top: -62, width: 68, height: 14, rotate: "-6deg" })} />
          <Cutout color={v("mustard")} edge="cut" shape="round" seed={55} depth={1} style={abs({ left: -18, top: -80, width: 36, height: 30 })} />
        </Pin>
      </Cutout>
    </div>
  );
}

function Vignette() {
  const [wave, setWave] = useState(0);
  return (
    <div className="mx-auto max-w-[1280px] px-2 md:px-6">
      <PaperStack parallax="pointer" style={{ height: "clamp(560px, 50vw, 640px)", overflowX: "clip" }}>
        <Cutout color={v("sky")} edge="deckle" seed={2} depth={0} style={abs({ inset: "10px 10px 14% 10px", height: "auto" })} />
        {[[8, 30, 1], [21, 52, 2], [44, 18, 3], [58, 40, 4], [70, 12, 5], [93, 22, 6]].map(([x, y, k]) => (
          <Cutout key={k} className="pc-star" color={v("mustard")} edge="cut" shape="round" seed={90 + k} depth={1} style={abs({ left: `${x}%`, top: `${y}%`, width: 12, height: 12, ...pad("0") })} />
        ))}
        <Cutout color={v("sun")} edge="torn" shape="round" seed={5} depth={1} style={abs({ right: "12%", top: "9%", width: "clamp(80px, 11vw, 132px)", aspectRatio: "1" })} />
        <Cutout color={v("paper")} edge="torn" seed={6} depth={1} style={abs({ right: "26%", top: "24%", width: 150, height: 34, rotate: "-3deg" })} />
        <Cutout color={v("indigo")} edge="torn" seed={8} depth={1} style={abs({ left: "-12%", width: "128%", top: "50%", height: "30%", rotate: "-4deg" })} />
        <div className="pc-tree" style={abs({ inset: 0, zIndex: 1, pointerEvents: "none" })}>
          <Cutout color={v("bark")} edge="cut" seed={12} depth={2} style={abs({ right: "21%", bottom: "30%", width: 26, height: 150, rotate: "2deg" })} />
          <Cutout color={v("leaf")} edge="torn" shape="round" seed={13} depth={2} style={abs({ right: "13%", bottom: "46%", width: 170, height: 140 })} />
          <Cutout color={v("teal")} edge="torn" shape="round" seed={14} depth={2} style={abs({ right: "20%", bottom: "54%", width: 130, height: 110 })} />
        </div>
        <Cutout color={v("teal")} edge="torn" seed={9} depth={2} style={abs({ left: "-10%", width: "120%", top: "63%", height: "24%", rotate: "2.5deg" })} />
        <Cutout color={v("leaf")} edge="torn" seed={10} depth={3} style={abs({ left: "-10%", width: "120%", top: "78%", height: "20%", rotate: "-1.5deg" })} />
        <Cutout color={v("leaf")} edge="cut" seed={15} depth={3} style={abs({ left: "calc(16% + 116px)", bottom: "13%", width: 6, height: 46 })} />
        <Cutout color={v("teal")} edge="cut" shape="round" seed={16} depth={3} style={abs({ left: "calc(16% + 92px)", bottom: "calc(13% + 36px)", width: 30, height: 16, rotate: "-20deg" })} />
        <Cutout color={v("leaf")} edge="cut" shape="round" seed={17} depth={3} style={abs({ left: "calc(16% + 120px)", bottom: "calc(13% + 40px)", width: 32, height: 16, rotate: "16deg" })} />
        <Gardener wave={wave} />
        <div style={abs({ left: "clamp(24px, 6vw, 88px)", top: "clamp(28px, 7%, 64px)", right: 24, zIndex: 4 })}>
          <h3 style={{ display: "flex", flexWrap: "wrap", gap: "10px 14px", margin: 0, maxWidth: 600 }} aria-label="From seed to tree">
            <Word color={v("tomato")} ink="#FBF7EE" seed={21} tilt={-2}>From</Word>
            <Word color={v("mustard")} ink="#2A2522" seed={22} tilt={1.5}>seed</Word>
            <Word color={v("paper")} ink="#2A2522" seed={23} tilt={-1}>to</Word>
            <Word color={v("teal")} ink={v("on-teal")} seed={24} tilt={2}>tree</Word>
          </h3>
          <Cutout color={v("paper")} edge="torn" seed={25} depth={2} style={{ marginTop: 18, maxWidth: 380, rotate: "-0.8deg" }}>
            <p style={{ margin: 0, fontSize: 16, lineHeight: 1.45, color: "#2A2522" }}>How one acorn becomes an oak. Move the pointer to shift the layers; hover the gardener.</p>
            <label className="pc-label" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 12px", marginTop: 10 }}>
              Wave
              <input type="range" min={-25} max={25} value={wave} onChange={(e) => setWave(Number(e.target.value))} style={{ flex: "1 1 140px", accentColor: "#2A2522" }} />
            </label>
          </Cutout>
        </div>
      </PaperStack>
    </div>
  );
}

const EDGES = [["torn", "#E8553D", "#FBF7EE"], ["cut", "#F2B33D", "#2A2522"], ["deckle", "#2E7D6B", "#FBF7EE"]] as const;

function PinDemo() {
  const [angle, setAngle] = useState(-20);
  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div style={{ position: "relative", width: 180, height: 150 }}>
        <Cutout color={v("indigo")} edge="cut" seed={61} depth={2} style={abs({ left: 30, top: 20, width: 90, height: 110 })}>
          <Pin at={["88%", "16%"]} angle={angle}>
            <Cutout color={v("mustard")} edge="cut" seed={62} depth={1} style={abs({ left: -11, top: -11, width: 22, height: 80 })} />
          </Pin>
        </Cutout>
      </div>
      <label className="flex items-center gap-3 text-[14px] font-semibold text-ink">angle {angle}°
        <input type="range" min={-60} max={30} value={angle} onChange={(e) => setAngle(Number(e.target.value))} style={{ accentColor: "var(--accent)" }} />
      </label>
    </div>
  );
}

/** A cut-paper bar chart: edgePath gives each bar a hand-cut outline. */
function Bars() {
  const rows = [["Oak", 80], ["Beech", 62], ["Ash", 45], ["Birch", 30]] as const;
  const colors = ["#2E7D6B", "#7FA349", "#F2B33D", "#E8553D"];
  return (
    <svg viewBox="0 0 300 168" className="h-auto w-full max-w-[340px]" role="img" aria-label="Years to the first acorns: oak 80, beech 62, ash 45, birch 30">
      {rows.map(([name, n], i) => (
        <g key={name} transform={`translate(64 ${10 + i * 40})`}>
          <path d={edgePath(n * 2.6, 28, 70 + i, "cut")} fill={colors[i]} />
          <text x={-10} y={19} textAnchor="end" fontSize="14" fontWeight="700" fill="var(--ink)">{name}</text>
          <text x={n * 2.6 - 8} y={19} textAnchor="end" fontSize="13" fontWeight="700" fill="#2A2522">{n}</text>
        </g>
      ))}
    </svg>
  );
}

export default function Paper() {
  return (
    <Chapter id="paper">
      <style>{CSS}</style>
      <Surface kind="paper" style={{ background: "var(--page)" }}>
        <Vignette />
        <Parts>
          <Specimen name="Cutout" purpose="A piece of paper with a seeded edge and the page's one fibre texture; children stay real text." code={`<Cutout color="#E8553D" edge="torn" seed={3} depth={2}>…</Cutout>\n// edge: torn · cut · deckle   shape="round" for suns and heads`}>
            <div className="flex flex-wrap items-center justify-center gap-5">
              {EDGES.map(([edge, color, ink], i) => (
                <Cutout key={edge} color={color} edge={edge} seed={11 + i} depth={2} style={{ width: 120, height: 84, rotate: `${i % 2 ? 1.5 : -1.5}deg` }}><span className="pc-label" style={{ color: ink }}>{edge}</span></Cutout>
              ))}
              <Cutout color="#2B3A67" edge="cut" shape="round" seed={14} depth={2} style={{ width: 92, height: 92 }}><span className="pc-label" style={{ color: "#FBF7EE" }}>round</span></Cutout>
            </div>
          </Specimen>
          <Specimen name="Cutout · depth" purpose="0 lies flat; each step up lifts the piece with a longer contact shadow." code={`<Cutout color="#FBF7EE" depth={0} />  …  <Cutout depth={3} />`}>
            <div className="flex flex-wrap items-end justify-center gap-4">
              {([0, 1, 2, 3] as const).map((d) => (
                <Cutout key={d} color="#FBF7EE" edge="cut" seed={20 + d} depth={d} style={{ width: 78, height: 78 + d * 12 }}><span className="pc-label">depth {d}</span></Cutout>
              ))}
            </div>
          </Specimen>
          <Specimen name="Cutout · jitter" purpose="Re-places a piece by hand twelve times a second: the stop-motion idle." code={`<Cutout color="#F2B33D" edge="cut" seed={7} jitter>…</Cutout>`}>
            <div className="flex gap-6">
              <Cutout color="#F2B33D" edge="cut" seed={31} depth={2} style={{ width: 120, height: 90 }}><span className="pc-label">still</span></Cutout>
              <Cutout color="#F2B33D" edge="cut" seed={32} depth={2} jitter style={{ width: 120, height: 90 }}><span className="pc-label">jitter</span></Cutout>
            </div>
          </Specimen>
          <Specimen name="PaperStack" purpose="Stacks its Cutouts by depth like a multiplane rig; move the pointer and the front layers slide more." code={`<PaperStack parallax="pointer">…cutouts at depth 0–3…</PaperStack>\n// parallax: pointer · scroll · none`}>
            <PaperStack parallax="pointer" style={{ position: "relative", width: "100%", maxWidth: 360, height: 200 }}>
              <Cutout color={v("sky")} edge="deckle" seed={41} depth={0} style={abs({ inset: 0 })} />
              <Cutout color={v("sun")} edge="torn" shape="round" seed={42} depth={1} style={abs({ right: 40, top: 22, width: 64, height: 64 })} />
              <Cutout color={v("indigo")} edge="torn" seed={43} depth={1} style={abs({ left: -20, right: -20, top: 96, height: 70, rotate: "-3deg" })} />
              <Cutout color={v("teal")} edge="torn" seed={44} depth={2} style={abs({ left: -20, right: -20, top: 128, height: 60, rotate: "2deg" })} />
              <Cutout color={v("leaf")} edge="torn" seed={45} depth={3} style={abs({ left: -20, right: -20, top: 160, height: 60, rotate: "-1deg" })} />
            </PaperStack>
          </Specimen>
          <Specimen name="Pin" purpose="A brad at a joint: the limb swings around it in held steps that land hard." code={`<Cutout …>\n  <Pin at={["88%", "16%"]} angle={angle}>\n    <Cutout … style={{ position: "absolute", left: -11, top: -11, width: 22, height: 80 }} />\n  </Pin>\n</Cutout>`}><PinDemo /></Specimen>
          <Specimen name="edgePath" purpose="The cut outline as SVG path data, for shapes of your own: here, a cut-paper bar chart." code={`<path d={edgePath(width, height, seed, "cut")} fill="#2E7D6B" />`}><Bars /></Specimen>
        </Parts>
      </Surface>
    </Chapter>
  );
}
