---
title: What-if
when: a calculator or tool where the reader types or drags their own numbers and sees the result change at once, with what it means over time
tags: what if, calculator, tool, simulator, scenario, estimate, my numbers, payback, savings, how long until, how much would, try it, budget
pairs: look/picture-book, look/editorial-paper, motion/fluid
avoid: form/monitor
kit: useParam, useParamState, useQuery, Stat, fmt, Press, Reveal
---
# What-if

## When it fits

The reader's **own numbers decide the answer**: "what happens if", "how long until", "how much would I save", "when does it pay back". A formula or a model with inputs. It works when the reader can change an input and see the result at once.

## How it works

**Layout:** the inputs and their result share the first screen.
- **The sentence:** the reader's numbers written into a sentence as inputs ("A **6** kW system at **$2.80** a watt pays back in **9 years**"). Each input is a `number` param shown as `{{size}}` in prose, or a stepper or slider in a design.
- **The result,** right beside the inputs, as one big number.
- **What it means over time:** a chart where the money crosses from loss to gain, the tank fills, the date arrives.
- **The assumptions,** in a callout or a footnote, each one stated.

**Data:** no data file is needed. Put the fixed assumptions in a one-row `inline` dataset and compute every result in SQL over the params, so everything moves as they drag. In a page design, `useParamState` sets a param and `useQuery` brings the result; or keep the formula in the design itself.

**The reader's controls:** chunky steppers (−/+) for small counts, sliders for continuous amounts, a select for a few presets. Each control says its unit. Buttons respond on press (`Press`).

**A physical metaphor** makes it land: a tank filling, a stack of coins, a calendar filling up.

## Never

- Fix one arbitrary scenario: the reader's numbers are the point.
- Hide an assumption that changes the answer.
- Put the result below the fold, away from the inputs.
- Count numbers up from zero for decoration; the result changes as they drag, which is enough.

## Make it yours

- **The inputs** are the three to five things this reader actually knows about themselves, in their units.
- **The sentence** is written the way they would say it.
- **The picture** is this subject's metaphor (water in a tank, a battery draining, a runway of months).
- **The defaults** are a typical reader's numbers, and an "average person" line shows where they stand.
- **The look**: playful for a personal habit, editorial for money, technical for engineering.

## Example

`examples/tool.md` (solar payback: params in the sentence, results computed in SQL), `examples/water.md` (a picture-book tank filled by chunky steppers).

## Skeleton

Files `Body.tsx` (the layout) and `content.ts` (`export const CONTENT`: every word and number, as sample values). CONTENT's shape:

```ts
type Content = {
  title: string;
  intro: string;
  // the formula in Body.tsx reads these ids: months = ceil((goal - saved) / monthly)
  inputs: { id: "goal" | "saved" | "monthly"; label: string; unit: string; step: number; min: number; max: number; value: number }[];
  result: { label: string; none: string };
  assumption: string;
};
```

Replace `content.ts` whole with `editFile` `{"path": "content.ts", "content": "export const CONTENT = {…};"}` matching this type; keep `Body.tsx` unless you want a different layout.
