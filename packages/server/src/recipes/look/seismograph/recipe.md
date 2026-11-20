---
title: Seismograph
when: a phosphor-green terminal look, glowing mono type on black with scanlines, for live signals, earthquakes, networks, servers, hacking and mission control
tags: seismograph, terminal, phosphor, crt, retro computer, green screen, hacker, mission control, signals, logs, live data, scanlines, monospace, ops
pairs: form/monitor, form/explainer, form/what-if, motion/continuous, motion/stepped
avoid: motion/scroll-scrub
kit: Surface, useClock, Reveal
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

**Surface:** scanlines over everything (a fixed overlay, `repeating-linear-gradient(0deg, rgba(0,0,0,.28) 0 1px, transparent 1px 3px)` with `pointer-events: none`), and a faint glow on accent type (`filter: drop-shadow(0 0 4px var(--accent))`).

**Materials:** light on glass. Lines and dots in the accent at varying opacity; old data fades, fresh data glows. In 3D, `Glow` on black.

**Components:**
- A header line in uppercase mono with `//` separators (`NETWORK // GLOBAL // LIVE`), a glowing display headline in uppercase.
- Readouts: label above in small muted caps, value in the display face, right aligned.
- Grids as dashed accent lines at low opacity.
- Buttons as outlined accent boxes with `▶ PLAY`, `■ STOP`.
- A strip chart (the seismograph trace) that doubles as a scrubber.

**Motion character:** instrument motion. Traces scroll, the newest event pings once (a ring that grows and fades), clocks tick in steps. Fast and exact, no bounce. Under reduced motion, pings stop and fresh items are marked by colour alone.

## Never

- More than one glow per element, or glow on body text (it blurs reading).
- Colours outside the green family, except `warn` for warnings.
- Scroll-scrubbed cinematic travel: this look reads live data, not a film.
- Scanlines so dark the text loses contrast.
- Pings that keep pulsing under reduced motion.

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
