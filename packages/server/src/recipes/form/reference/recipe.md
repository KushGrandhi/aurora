---
title: Reference
when: a catalogue, directory or glossary people browse, search and filter to look things up and compare one item with its group
tags: reference, catalogue, directory, lookup, search, filter, browse, glossary, index, encyclopedia, collection, specimens, list of items
pairs: look/field-guide, look/editorial-paper, motion/materialize
avoid: form/story, motion/scroll-scrub
kit: SearchTable, Tabs, Picker, useQuery, useParamState, fmt, Materialize
---
# Reference

## When it fits

The reader wants to **look things up**: a catalogue of teas, a glossary of terms, a directory of services, a collection of specimens, a list of APIs. They arrive with an item in mind, or want to browse a group and compare one item with the rest. It works when they find their item in seconds.

## How it works

**Layout:** the list itself first.
- A header with the collection's name and a search field (it narrows the list as they type, in the page).
- A filter by group (family, category, type), as a row of chips or a select on a phone.
- The items as a numbered grid of cards (`grid gap-px sm:grid-cols-2 lg:grid-cols-4`) or a `SearchTable`; each card carries a small drawing or glyph, the name, and two facts.
- The picked item's detail beside or below the grid, comparing it with its group (a small chart, a wheel, a row of bars against the family average).
- Counts and charts, if any, come after.

**Data:** the group filter and the picked item are params (`useParamState`), so the detail's queries re-run; the search narrows in the page with plain React state.

**The reader's controls:** search, filter, pick. Headings match what people look for.

**Motion:** the detail appears and leaves along the same path (`Materialize`); cards don't animate on every filter.

## Never

- Put charts or counts before the list.
- Make the reader scroll past an intro to reach the search.
- Bury the comparison: the picked item against its group is the payoff.
- A wall of identical cards with nothing drawn: give each item a mark that tells them apart.

## Make it yours

- **The groups** are how people in this field sort things (families, eras, regions).
- **The card** shows the two facts people compare most.
- **The mark** on each card is drawn from the subject (a leaf shape, a flag, an icon, a colour swatch).
- **The comparison** fits: a wheel for profiles, bars for a few measures, a timeline for dates.
- **The look**: a botanical plate for nature, a library card for books, a spec sheet for hardware.

## Example

`examples/fieldguide.md` (a field guide to tea: a numbered grid, a family filter, a flavour wheel against the family).
