import type { CSSProperties } from "react";
import { Cutout, PaperStack, Pin, Surface } from "aurora/kit";
import Body from "./Body";

// Paper cut-out: a kraft ground, a multiplane band of torn paper (sky, sun, three hills) with the title cut one word
// per piece, a puppet on brads, the form's layout on a deckled sheet laid over the band, and a torn strip at the foot.
const TITLE = ["Made", "by", "hand"];
const COLOPHON = "Cut, layered and pinned by hand. Every piece on this page is paper.";

const C = { paper: "#FBF7EE", ink: "#2A2522", tomato: "#E8553D", mustard: "#F2B33D", teal: "#2E7D6B", indigo: "#2B3A67", leaf: "#7FA349", sky: "#BCD8D2", skin: "#EFB48A" };
const WORDS = [[C.tomato, C.paper], [C.mustard, C.ink], [C.teal, C.paper], [C.indigo, C.paper]];
const abs = (s: CSSProperties): CSSProperties => ({ position: "absolute", ...s });
const pad = (p: string) => ({ ["--kit-cut-pad" as string]: p });

export default function App() {
  return (
    <Surface kind="paper" className="min-h-screen bg-page font-body text-ink">
      <PaperStack parallax="pointer" style={{ position: "relative", height: "clamp(300px, 34vw, 420px)", overflowX: "clip" }}>
        <Cutout color={C.sky} edge="deckle" seed={2} depth={0} style={abs({ inset: "12px 12px 16% 12px" })} />
        <Cutout color={C.mustard} edge="torn" shape="round" seed={5} depth={1} style={abs({ right: "12%", top: "12%", width: "clamp(72px, 10vw, 120px)", aspectRatio: "1" })} />
        <Cutout color={C.indigo} edge="torn" seed={8} depth={1} style={abs({ left: "-10%", width: "120%", top: "58%", height: "30%", rotate: "-3deg" })} />
        <Cutout color={C.teal} edge="torn" seed={9} depth={2} style={abs({ left: "-10%", width: "120%", top: "72%", height: "24%", rotate: "2deg" })} />
        <Cutout color={C.leaf} edge="torn" seed={10} depth={3} style={abs({ left: "-10%", width: "120%", top: "86%", height: "20%", rotate: "-1.5deg" })} />
        <Cutout color={C.tomato} edge="cut" seed={41} depth={3} jitter style={abs({ left: "62%", bottom: "11%", width: 52, height: 72 })}>
          <Pin at={["50%", "4%"]}><Cutout color={C.skin} edge="cut" shape="round" seed={42} depth={1} style={abs({ left: -21, top: -42, width: 42, height: 44 })} /></Pin>
          <Pin at={["16%", "16%"]} angle={20}><Cutout color={C.mustard} edge="cut" seed={43} depth={1} style={abs({ left: -8, top: -8, width: 16, height: 50 })} /></Pin>
          <Pin at={["84%", "16%"]} angle={-140}><Cutout color={C.mustard} edge="cut" seed={44} depth={1} style={abs({ left: -8, top: -8, width: 16, height: 50 })} /></Pin>
        </Cutout>
        <div role="heading" aria-level={1} aria-label={TITLE.join(" ")} style={abs({ left: "clamp(20px, 6vw, 88px)", top: "clamp(24px, 9%, 60px)", right: 20, zIndex: 4, display: "flex", flexWrap: "wrap", gap: "10px 14px", margin: 0 })}>
          {TITLE.map((w, i) => (
            <Cutout key={i} color={WORDS[i % 4][0]} edge="cut" seed={21 + i} depth={2} style={{ rotate: `${i % 2 ? 1.5 : -2}deg`, ...pad("0.08em 0.22em 0.14em") }}>
              <span aria-hidden style={{ display: "block", font: "850 clamp(36px, 6vw, 76px)/1 var(--aurora-display)", color: WORDS[i % 4][1] }}>{w}</span>
            </Cutout>
          ))}
        </div>
      </PaperStack>
      <Cutout color={C.paper} edge="deckle" seed={7} depth={1} className="relative mx-auto -mt-8 max-w-6xl" style={{ ["--page" as string]: C.paper, ...pad("12px 6px") }}>
        <Body />
      </Cutout>
      <footer className="mx-auto max-w-2xl px-5 pb-12 pt-10">
        <Cutout color={C.mustard} edge="torn" seed={31} depth={2} style={{ rotate: "-1deg" }}>
          <p className="m-0 text-center font-semibold" style={{ color: C.ink }}>{COLOPHON}</p>
        </Cutout>
      </footer>
    </Surface>
  );
}
