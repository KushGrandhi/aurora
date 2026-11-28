---
title: Seismograph
when: a phosphor-green terminal look, glowing mono type on black with scanlines, for live signals, earthquakes, networks, servers, hacking and mission control
tags: seismograph, terminal, phosphor, crt, retro computer, green screen, hacker, mission control, signals, logs, live data, scanlines, monospace, ops
pairs: form/monitor, form/explainer, form/what-if, motion/continuous, motion/stepped
avoid: motion/scroll-scrub
kit: useStepped, useClock, Scrubber, Legend, useFluid, Glow
---
# Seismograph

## When it fits

Live signals and machines: **earthquakes, network traffic, server health, sensor feeds, mission control**, anything read off an instrument. The mood is "alert, technical, a little retro". The genre is the CRT terminal and the seismograph drum.

## How it works

**Palette:** near-black with a green cast, pale phosphor ink, bright phosphor accent. Warnings use the `warn` token (amber), never a second green.

```json
"palette": { "page": "#040807", "ink": "#c9f7d6", "accent": "#3dff8a" }
```

**Fonts:** a pixel terminal face for display, a clean mono for body: `"fonts": { "display": "VT323", "body": "JetBrains Mono" }`. Alternatives: Share Tech Mono, IBM Plex Mono.

**Layout:**
- Scanlines over everything: a fixed overlay (`repeating-linear-gradient(0deg, rgba(0,0,0,.28) 0 1px, transparent 1px 3px)`, `pointer-events: none`).
- A header line in uppercase mono with `//` separators (`NETWORK // GLOBAL // LIVE`), a glowing display headline in uppercase (`filter: drop-shadow(0 0 4px var(--accent))`, on accent type only).
- Readouts: a small muted caps label above, the value in the display face, right aligned. Grids as dashed accent lines at low opacity.
- Buttons as outlined accent boxes: `▶ PLAY`, `■ STOP`. Lines and dots in the accent at varying opacity: old data fades, fresh data glows.

**Motion character:** instrument motion. Traces scroll, the newest event pings once (a ring that grows and fades), clocks and cursors tick in steps. Fast and exact, no bounce. Under reduced motion, pings stop, the cursor stays lit and fresh items are marked by colour alone.

## Compose

| Trait | Kit part | Props and values |
|---|---|---|
| Cursor and clock readouts that tick, not glide | `useStepped` | `useStepped(2)` for the cursor (`frame % 2`), `useStepped(1)` for a seconds readout; paused under reduced motion |
| Traces that scroll on one clock | `useClock` | `useClock({ speed: 60, period: 86400 })`; one animation loop reads `clock.ref.current` and shifts the trace's `transform` |
| The strip chart doubles as a scrubber | `Scrubber` | `clock`, `marks={[{ at: 3600 * 4, label: "M5.1" }]}`, `label="Time of day"`; its track and thumb take the phosphor accent |
| Channel keys that filter | `Legend` | `items` with `name`, `color: "--accent"` or `"--warn"`, `active`, `onClick` |
| The newest event pings once | `useFluid` | `const { reduced } = useFluid()`; render the ring only when `!reduced`, a `motion.circle` from `r` 4 to 24, opacity 1 to 0, once |
| A glowing 3D globe or radar | `Glow` | `<Glow color="--accent" intensity={0.6} />` on wireframe meshes over black |

The shell below is the starter's `App.tsx`, byte for byte: the black screen, the scanlines, the status header with its stepped cursor and the status line around the form's layout.

```tsx
import { useStepped } from "aurora/kit";
import Body from "./Body";

// Seismograph: a black phosphor screen, scanlines over everything (they never catch the pointer), a status header
// in uppercase mono with a cursor that blinks in held steps, the form's layout on the screen, and a status line.
const STATION = { system: "Field station", location: "Sector 7", status: "Live" };
const FOOTER = "Signal nominal. Readings refresh as they arrive.";

const CSS = `
.scan{background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 1px,transparent 1px 3px)}
.glow{filter:drop-shadow(0 0 4px var(--accent))}
`;

/** The cursor ticks on a 2 fps stepped clock; under reduced motion the clock is paused and the cursor stays lit. */
function Cursor() {
  const { frame } = useStepped(2);
  return <span aria-hidden style={{ opacity: frame % 2 ? 0 : 1 }}>_</span>;
}

export default function App() {
  return (
    <div className="relative min-h-screen bg-page font-body text-ink">
      <style>{CSS}</style>
      <div className="scan pointer-events-none fixed inset-0 z-20" aria-hidden />
      <header className="mx-auto max-w-6xl px-5 pt-6 md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color-mix(in_oklab,var(--accent),transparent_70%)] pb-3 text-xs uppercase tracking-[0.3em] text-muted">
          <span>{STATION.system} // {STATION.location}</span>
          <span className="glow text-accent">● {STATION.status}<Cursor /></span>
        </div>
      </header>
      <main className="relative">
        <Body />
      </main>
      <footer className="mx-auto max-w-6xl px-5 pb-10 md:px-10">
        <p className="border-t border-[color-mix(in_oklab,var(--accent),transparent_70%)] pt-3 text-xs uppercase tracking-[0.2em] text-muted">&gt; {FOOTER}</p>
      </footer>
    </div>
  );
}
```

## Never

- More than one glow per element, or glow on body text (it blurs reading).
- Colours outside the green family, except `warn` for warnings.
- Scroll-scrubbed cinematic travel: this look reads live data, not a film.
- Scanlines so dark the text loses contrast.
- Pings that keep pulsing, or a blinking cursor, under reduced motion.
- A smooth CSS blink or tween on a readout: instruments tick.

## Make it yours

- **The phosphor** can be amber (`#ffb000` on `#0c0800`) for a vintage feel, or cyan for sonar and radar.
- **The header line** speaks your system's language (station codes, host names, call signs).
- **The trace** is your signal: a heartbeat, a packet rate, a tide.
- **The headline** says what is happening now, in caps.
- **Density** fits the instrument: a radar is sparse, a log wall is packed.

## Example

`examples/quakes.md` (a year of earthquakes on a phosphor world grid, a seismograph strip that scrubs the day).

## Starter

Design item `page`, files `App.tsx` (the black screen, scanlines and status header), `Body.tsx` (the form's layout) and `content.ts` (its words and numbers).

- `App.tsx` anchor `const STATION = { system: "Field station", location: "Sector 7", status: "Live" };`: the header line (system name, location, status); replace with your own.
- `App.tsx` anchor `const FOOTER = "Signal nominal. Readings refresh as they arrive.";`: the status line at the bottom of the screen.

Each anchor is a whole line that occurs exactly once in `App.tsx`: use it as the `find` of an `editFile` edit and put your line in `replace`. `Body.tsx` and `content.ts` come from the form's skeleton; the form's `## Skeleton` section (in `start`'s result, and in the form's recipe) gives the shape to fill `content.ts` with.

The palette and fonts are on the view; change them with patch to fit the subject.
