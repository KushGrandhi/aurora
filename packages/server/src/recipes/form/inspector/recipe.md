---
title: Inspector
when: understand a decision case by case, picking one item and seeing every rule or step that scored it, with the threshold the reader can move
tags: inspector, case by case, pick one, drill down, why did this happen, rules, pipeline, model decision, debug, threshold, cutoff, breakdown
pairs: look/sage-inspector, motion/fluid, form/reference
avoid: form/landing
kit: Picker, Bars, SearchTable, Tabs, useQuery, useParamState, fmt, Surface
---
# Inspector

## When it fits

The reader wants to understand a **decision or a pipeline one case at a time**: why this email landed in spam, why this loan was declined, how this order was priced, what each stage did to this request. There is a set of cases, a rule or score that treats each one, and usually one knob (a cutoff, a weight) that decides them all.

## How it works

**Layout:** a whole-page design (`display: "page"`) built from the view's queries.
- A header: the question as the headline ("Why did this land in spam?"), one line on what to do, and the knob in the corner (a range input for the cutoff, with what it catches: "37 of 400 caught").
- A `Picker` of cases: a rail from `md` up, a select on a phone (`md:grid-cols-[280px_minmax(0,1fr)]`).
- The picked case: each rule or step that scored it, as a running total in `Bars`, with the threshold drawn across and the bars over it highlighted.
- A second tab (`Tabs`) with every case in a `SearchTable`; clicking a row inspects it.

**Data:** the pick and the knob are view params the design sets with `useParamState`; queries filter by them and re-run, and `useQuery` brings the new rows. Every number comes from a query.<!--hosted--> Data is inline in the view.<!--/hosted-->

**The reader's controls:** pick a case, move the knob, search the list. Everything else follows.

## Never

- Show an average case instead of real ones.
- Make the reader leave the case to see the knob's effect: the knob and its result share the screen.
- Put the explanation in prose when a bar per rule shows it.
- Hide the threshold: draw it, label it, colour what crosses it.

## Make it yours

- **The question** in the headline is the one your reader actually asks of this system.
- **The steps or rules** are your system's, in the order it applies them; a pipeline may want a vertical flow instead of bars.
- **The knob** is whatever decides outcomes here (a cutoff, a price, a weight); if there are two, show both.
- **The pick** defaults to the most interesting case (the near miss, the surprising one), not the first row.
- **The look** fits the domain: a calm lab look for a filter, a ledger for money, a terminal for a network.

## Example

`examples/inspector.md` (a spam filter: pick an email, see each rule's score as a running total, drag the cutoff).
