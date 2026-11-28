// NOTE: these fixtures test the ranking mechanics only, not ranking quality. Their words were
// chosen with the test phrasings in view. Task 5 re-asserts the table and held-out thresholds
// against the real recipes via `recipes()`.
import type { Axis, Recipe } from "../../src/recipes/load.ts";

// Fixture recipe list for discovery tests. Task 5 switches the tests to `recipes()`.
type Row = [Axis, string, string, string, string, string[]?];
const ROWS: Row[] = [
  ["form", "story", "Data story", "A narrative that walks a reader through one finding, chapter by chapter, with charts as evidence.", "narrative, chapters, finding, article, trends", ["look/editorial-paper", "motion/scroll-scrub"]],
  ["form", "explainer", "Explainer", "Teach one idea to a general reader, plainly, with a few figures and short captions.", "teach, concept, lesson, overview, simple", ["look/editorial-paper"]],
  ["form", "mechanism", "Mechanism", "Open up a machine or system so the reader sees its parts and how they act on each other, step by step.", "mechanism, parts, engine, machine, pipeline, internals, process", ["look/blueprint", "motion/stepped"]],
  ["form", "inspector", "Inspector", "Explore a table of records: filter, group and compare slices of one dataset in several linked panels.", "explore, filter, table, slice, group, dataset, drill-down", ["look/sage-inspector"]],
  ["form", "ranking", "Ranking", "Order a set of candidates by criteria that matter to the person, so they can choose among options.", "rank, compare, choose, best, options, weights, score, shopping"],
  ["form", "monitor", "Monitor", "A page that is checked again and again to see whether something is healthy, with problems placed first.", "dashboard, morning, wrong, status, health, alerts, watch, errors, live, daily", ["motion/continuous"]],
  ["form", "what-if", "What-if", "Let the reader change assumptions and see a personal outcome recalculate from their own inputs.", "numbers, usage, scenario, calculator, sliders, personal, inputs, assumptions, cost, forecast", ["motion/fluid"]],
  ["form", "reference", "Reference", "A browsable catalogue of many entries that people look things up in, grouped and searchable.", "catalogue, lookup, index, entries, browse, directory"],
  ["form", "landing", "Landing page", "A page that introduces a product or project to newcomers, with a hero, features and a call to action.", "product, hero, marketing, homepage, startup, signup, pitch", ["look/swiss-poster", "motion/materialize"]],
  ["look", "editorial-paper", "Editorial paper", "Warm paper, serif type and quiet rules, like a magazine feature; the safe choice for prose with charts.", "serif, magazine, warm, readable, article, calm"],
  ["look", "blueprint", "Blueprint", "Blue grid, thin white lines and annotations, the look of an engineer's technical drawing.", "technical, engineering, schematic, grid, diagram, construction, drawing"],
  ["look", "swiss-poster", "Swiss poster", "Big grotesque type, strict grid, flat colour blocks and few words, confident and clean.", "bold, typographic, grid, modern, minimal, poster"],
  ["look", "seismograph", "Seismograph", "Dark trace-paper feel with jittery line work and red alerts, for measurements of shaking, pulses and signals.", "earthquake, seismic, tremor, signal, waveform, geology, map"],
  ["look", "field-guide", "Field guide", "Illustrated plates with Latin captions and soft greens, like a naturalist's handbook.", "nature, animals, plants, species, illustrated, birds, wildlife"],
  ["look", "brutalist", "Brutalist", "Raw system fonts, hard borders and clashing colours; deliberately ugly, anti-polish.", "raw, harsh, anti-design, loud, monospace"],
  ["look", "picture-book", "Picture book", "Round shapes, bright primary colours and big friendly lettering for children and playful topics.", "kids, children, playful, friendly, colourful, cartoon, fun, school"],
  ["look", "cinematic-dark", "Cinematic dark", "Near-black screen, glowing accents and wide letterboxed framing, like a film trailer.", "film, trailer, dramatic, glow, premium, launch, night"],
  ["look", "sage-inspector", "Sage inspector", "Calm grey-green panels with dense small type, built for long working sessions in a data tool.", "dense, tool, panels, analyst, quiet, workbench"],
  ["look", "fluid", "Fluid", "Translucent material, tight display type and springs, calm and content-first; the default look.", "apple, clean, material, springs, calm, default"],
  ["motion", "fluid", "Fluid", "Gentle easing so things drift into place; the default when nothing special is called for.", "smooth, gentle, easing, default, subtle"],
  ["motion", "scroll-scrub", "Scroll scrub", "Movement is tied to scroll position, so the reader scrubs through a sequence by scrolling.", "scroll, scrubbing, timeline, sequence, parallax, pinned, phases"],
  ["motion", "stepped", "Stepped", "Content advances in discrete steps on a click or key press, one stage at a time.", "steps, click, stages, slideshow, sequence, paging"],
  ["motion", "draw-on", "Draw-on", "Lines and outlines trace themselves across the screen, as if drawn by a pen.", "stroke, path, trace, route, outline, reveal, line"],
  ["motion", "continuous", "Continuous", "Things keep moving all the time, looping or updating as new data arrives.", "loop, live, ticking, stream, ambient, realtime"],
  ["motion", "materialize", "Materialize", "Elements fade and rise into view once as the page opens, then stay still.", "entrance, fade, reveal, intro, once, stagger"],
];

export const FIXTURES: Recipe[] = ROWS.map(([axis, name, title, when, tags, pairs]) => ({
  axis, name, title, when,
  tags: tags.split(",").map((t) => t.trim()),
  pairs: pairs ?? [], avoid: [], kit: [], body: "", files: {}, source: "builtin" as const,
}));
