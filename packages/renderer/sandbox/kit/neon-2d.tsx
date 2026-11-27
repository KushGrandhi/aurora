import { useMemo, type CSSProperties, type ElementType, type ReactNode } from "react";
import { mulberry32 } from "./effects.tsx";
import { NEON_PALETTE, hazeOf, neonShadow, sunGaps, useDark } from "./neon-world.tsx";

// The low-poly neon look without WebGL: tube type in CSS, and a still of the scene (sky, sun, ridge, grid) in SVG.

const STYLE_ID = "kit-neon-text-style";
const CSS = `
.kit-neon-text { --kit-neon: #FF2BD6; color: color-mix(in srgb, var(--kit-neon) 42%, #fff); text-shadow: ${neonShadow("var(--kit-neon)")};
  font-family: var(--aurora-display); font-weight: 400; letter-spacing: 0.1em; text-transform: uppercase; }
html:not(.dark) .kit-neon-text { color: color-mix(in oklab, var(--kit-neon) 66%, #1A0B33);
  text-shadow: 0 0 1px #fff, 0 0 6px color-mix(in srgb, var(--kit-neon) 55%, transparent), 0 0 18px color-mix(in srgb, var(--kit-neon) 35%, transparent); }
`;

function ensureStyle() {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.appendChild(s);
}

/**
 * A heading that glows like a neon tube: a lightened core with a white inner glow and three coloured layers
 * (2/6/14/28 px), uppercase with open tracking. On the light stage the ink is deepened toward violet (about a
 * third of the way to #1A0B33, readable at 4.5:1 on the pale sky) with a coloured halo.
 * Use it for one headline; body text stays crisp. `color` is any CSS colour, a `var(--x)` included.
 */
export function NeonText({ children, color = "#FF2BD6", as: Tag = "span", className = "", style }: { children: ReactNode; color?: string; as?: ElementType; className?: string; style?: CSSProperties }) {
  ensureStyle();
  return <Tag data-kit-neon-text className={`kit-neon-text ${className}`} style={{ ["--kit-neon" as string]: color, ...style }}>{children}</Tag>;
}

const W = 1600, H = 900, HZ = 372; // the horizon at about 41% of the height

/** The neon scene as a still picture, for browsers without WebGL: what Scene shows instead of a notice. */
export function NeonStill() {
  const dark = useDark();
  const p = NEON_PALETTE[dark ? "dark" : "light"];
  const haze = `#${hazeOf(p).getHexString()}`;
  const art = useMemo(() => {
    const r = mulberry32(7);
    const stars = Array.from({ length: 70 }, () => ({ x: r() * W, y: Math.pow(r(), 1.5) * HZ * 0.8, s: 0.6 + r() * 1.1 }));
    const ridge = Array.from({ length: 23 }, (_, i) => [(i / 22) * W, HZ - (i % 2 ? 18 : 40 + r() * 70) * (Math.abs(i - 11) > 3 ? 1 : 0.45)] as const);
    const rows = Array.from({ length: 16 }, (_, k) => HZ + (H - HZ) * (1.4 / (1.4 + k * 0.9)) ** 1.15);
    const cols = Array.from({ length: 29 }, (_, i) => (i - 14) * 150);
    return { stars, ridge, rows, cols };
  }, []);
  const R = 205, cx = W / 2, cy = HZ - R * 0.18;
  const crest = art.ridge.map(([x, y]) => `${x.toFixed(0)},${y.toFixed(0)}`).join(" ");
  return (
    <div data-kit-fallback="neon" className="absolute inset-0 overflow-hidden" role="img" aria-label="A neon horizon: a banded sun over a glowing grid">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" width="100%" height="100%" style={{ display: "block" }}>
        <defs>
          <linearGradient id="kns-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={p.top} /><stop offset={HZ / H * 0.55} stopColor={p.top} /><stop offset={HZ / H * 0.93} stopColor={p.horizon} /><stop offset={HZ / H} stopColor={haze} />
          </linearGradient>
          <linearGradient id="kns-sun" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.05" stopColor={p.sun[0]} /><stop offset="0.5" stopColor={p.sun[1]} /><stop offset="0.95" stopColor={p.sun[2]} />
          </linearGradient>
          <linearGradient id="kns-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={haze} /><stop offset="0.12" stopColor={p.floor} />
          </linearGradient>
          <linearGradient id="kns-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.25" stopColor="#fff" stopOpacity="0.5" /><stop offset="1" stopColor="#fff" />
          </linearGradient>
          <radialGradient id="kns-glow"><stop offset="0" stopColor={p.sun[1]} stopOpacity={dark ? 0.55 : 0.35} /><stop offset="1" stopColor={p.sun[1]} stopOpacity="0" /></radialGradient>
          <mask id="kns-bands">
            <rect x={cx - R} y={cy - R} width={2 * R} height={2 * R} fill="#fff" />
            {sunGaps().map((g, i) => <rect key={i} data-still="gap" x={cx - R} y={cy - g.y * R - (g.h * R) / 2} width={2 * R} height={g.h * R} fill="#000" />)}
          </mask>
          <mask id="kns-gridfade"><rect x="0" y={HZ} width={W} height={H - HZ} fill="url(#kns-fade)" /></mask>
          <filter id="kns-tube" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <rect width={W} height={H} fill="url(#kns-sky)" />
        {p.stars && art.stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#F5E9FF" opacity={0.7} />)}
        <ellipse cx={cx} cy={cy - 30} rx={R * 2.1} ry={R * 1.5} fill="url(#kns-glow)" />
        <circle cx={cx} cy={cy} r={R} fill="url(#kns-sun)" mask="url(#kns-bands)" />
        <polygon points={`0,${HZ} ${crest} ${W},${HZ}`} fill={p.ridge} />
        <polyline points={crest} fill="none" stroke={p.tube2} strokeWidth="2.5" strokeLinejoin="round" filter="url(#kns-tube)" />
        <rect x="0" y={HZ} width={W} height={H - HZ} fill="url(#kns-floor)" />
        <g data-still="grid" stroke={p.tube} strokeWidth="2" mask="url(#kns-gridfade)" filter="url(#kns-tube)">
          {art.rows.map((y, i) => <line key={`r${i}`} x1="0" x2={W} y1={y} y2={y} />)}
          {art.cols.map((dx, i) => <line key={`c${i}`} x1={cx + dx * 0.02} y1={HZ} x2={cx + dx * 2.2} y2={H} />)}
        </g>
      </svg>
    </div>
  );
}
