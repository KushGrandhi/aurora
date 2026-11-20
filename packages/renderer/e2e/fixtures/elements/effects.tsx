// Demo design for the shared effects: stepped time with hand jitter, line boil and film grain.
// elements.spec.ts renders it, scrolls it at phone width under a trace, and saves screenshots for a visual check.
import { Boil, Grain, useStepped } from "aurora/kit";

const INK = "#2a2620";
const PAPER = "#efe7d6";

function Sketch() {
  // a hand-drawn heron: plain strokes, so the boil is what makes them feel drawn
  return (
    <svg viewBox="0 0 220 200" width="220" height="200" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M60 170 L70 120 M80 170 L78 122" />
      <path d="M50 120 C40 90 70 70 110 78 C140 84 160 100 150 118 C130 132 90 132 70 122 Z" />
      <path d="M140 92 C150 60 150 40 140 28 C134 20 146 12 156 18 L190 22 L158 30" />
      <path d="M150 20 m-2 0 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0" fill={INK} />
      <path d="M70 100 C90 104 110 104 130 98 M76 110 C96 114 116 114 136 108" strokeWidth="1.4" />
      <path d="M20 176 C60 170 120 182 200 174" strokeWidth="1.6" />
    </svg>
  );
}

function Title() {
  const { jitter } = useStepped(12, { jitter: 0.5 });
  return (
    <h1 id="title" style={{ font: "700 44px/1.05 Georgia, serif", margin: "0 0 12px", letterSpacing: "-0.01em" }}>
      {"Field notes".split("").map((ch, i) => {
        const [dx, dy, rot] = jitter(i);
        return <span key={i} style={{ display: "inline-block", whiteSpace: "pre", transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)` }}>{ch}</span>;
      })}
    </h1>
  );
}

const DAYS = ["The heron at the weir", "Low water", "Fog on the reeds", "A second bird", "Rain", "The weir again"];

export default function App() {
  return (
    <div style={{ background: PAPER, color: INK, padding: "32px 16px 48px", font: "17px/1.6 Georgia, serif" }}>
      <Grain tone="warm" />
      <div style={{ maxWidth: 640, margin: "0 auto" }}>
        <Title />
        <p style={{ margin: "0 0 24px", opacity: 0.8 }}>Six mornings by the river, drawn on the spot.</p>
        <Boil amount={1.5}><Sketch /></Boil>
        {DAYS.map((d, i) => (
          <section key={d} style={{ marginTop: 28 }}>
            <h2 style={{ font: "600 22px/1.2 Georgia, serif", margin: "0 0 6px" }}>{i + 1}. {d}</h2>
            <p style={{ margin: 0 }}>
              The water came over the stones in a long sheet and the bird stood just below it, waiting. Every few minutes it moved one foot,
              then held still again. The light was flat and grey until about eight, when the sun found a gap and the reeds went gold.
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
