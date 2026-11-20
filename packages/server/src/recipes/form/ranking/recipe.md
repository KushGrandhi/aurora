---
title: Ranking
when: compare and choose between options by weighing what matters to the reader, the list re-sorting live as they drag the weights
tags: ranking, compare, choose, decide, options, trade-offs, weights, score, leaderboard, which is best, versus, shortlist
pairs: look/swiss-poster, look/brutalist, motion/fluid
avoid: form/story
kit: Bars, useQuery, useParamState, fmt, Reveal
---
# Ranking

## When it fits

The reader has to **choose between options** and the answer depends on what they care about: which city to move to, which plan to buy, which vendor to pick, which feature to build first. "Which should we…", "compare", "A or B", "rank". Two to twelve options, three to six measures.

## How it works

**Layout:** a page with a sticky aside of weights on the left (`md:col-span-3 md:sticky md:top-6`) and the ranked list on the right.
- The headline asks the reader's question ("Where should you move?").
- Each weight is a labelled range (0 to 10) with its colour swatch and value.
- Each option is a row: its rank as a giant numeral, its name, its score, and one bar split by what earned the score (one segment per measure, in that measure's colour). The leader is set apart.
- A line under the list states the trade-off that decides it ("Lisbon wins on cost; Zurich on safety").

**Data:** each weight is a `number` param; the score is computed in SQL from the params and each option's normalised measures (0 to 1), so the list re-sorts as the reader drags. The rows come in with `useQuery`, the weights with `useParamState`.

**The reader's controls:** the weights. Optionally, clicking an option shows its measures beside the leader's.

**Motion:** when the order changes, rows move to their new place (a layout spring) rather than jumping, so the reader sees who overtook whom.

## Never

- Hide how the score is made: the split bar shows it.
- Pick the winner for the reader with fixed weights.
- Put options on different scales; normalise each measure first and say so.
- Use more than six measures; the weights become noise.

## Make it yours

- **The measures** are what people in this decision actually weigh, in their words.
- **The default weights** reflect a sensible reader, and the headline says what changes the answer.
- **The options** carry what makes them recognisable (a city's country, a plan's price).
- **The layout** may be columns side by side for two or three options, instead of a list.
- **The look**: a Swiss poster suits a crisp decision; a ledger suits money; a playful look suits a kids' "which pet" choice.

## Example

`examples/ranking.md` (eight cities ranked by four weights the reader drags; Swiss poster).
