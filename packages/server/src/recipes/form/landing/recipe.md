---
title: Landing page
when: a landing page or website that pitches a product, launch or idea, persuading the reader with one promise, proof and a call to action
tags: landing page, website, homepage, pitch, product, launch, marketing, sell, startup, pricing, sign up, persuade, promo, hero section
pairs: look/editorial-paper, look/cinematic-dark, motion/fluid, motion/materialize
avoid: form/monitor
kit: Reveal, Stagger, Press, Materialize, Pane, Surface
---
# Landing page

## When it fits

The reader should **be persuaded**: a product page, a launch, a pitch for an idea, an event, a personal site. "Landing page", "website", "pitch", "sell". One promise, proven, with one thing to do next.

## How it works

**Layout:** a whole-page design (`display: "page"`, the view's only item). It reads top to bottom as an argument, and its sections are components:
1. **Nav**, sticky, with the name and one action.
2. **Hero:** the promise as the headline (what it does for the reader, not what it is), one line under it, the action, and the product itself beside it, built from tokens (a mockup of the app, the object in 3D, a drawing).
3. **Proof:** who uses it, a number, a quote.
4. **What it does:** three to five features, each with its own picture, not a row of identical cards.
5. **How it works:** three steps.
6. **Price**, if there is one, and **doubts answered** (an accordion).
7. **Ask again,** then a footer.

That order is one possible argument, not a required one; a product story may be a single scrolling film.

**The reader's controls:** the call to action (it responds on press), the accordion, maybe a toggle (monthly / yearly) or a live demo in the hero. Clicks go back with `aurora.send("chose", {...})`<!--hosted-->, which this server records but cannot read back to you<!--/hosted-->.

**Motion:** the hero arrives in one orchestrated moment (`Stagger`); sections below reveal once as they enter; the FAQ opens along the same path it closes.

## Never

- External images, fonts or scripts: the sandbox has no network. Build the product from tokens, SVG or 3D.
- Lorem ipsum, empty image boxes, or "Feature 1".
- A purple-to-blue gradient, glow blobs or glass on everything with no reason in the subject.
- The same fade-and-rise on every section.
- Fixed heights on sections; let content size them.

## Make it yours

- **The promise** is this product's, in the reader's words.
- **The hero picture** is the product doing its job, made for it.
- **The order** follows the argument this product needs: a tool leads with the demo, a cause leads with the stake, an event leads with the date.
- **The proof** is specific (a name, a number), not generic praise.
- **The look** comes from the product's world: paper and ink for a writing app, dark and cinematic for a camera, bright for a kids' product.

## Example

`examples/landing.md` (a notes app: nav, hero with a token-built mockup, proof, features, how it works, pricing, FAQ, call to action, footer).

## Skeleton

Files `Body.tsx` (the layout) and `content.ts` (`export const CONTENT`: every word and number, as sample values). CONTENT's shape:

```ts
type Content = {
  name: string;
  promise: string;
  sub: string;
  action: string; // the button
  proof: { value: string; label: string }[];
  features: { title: string; text: string }[];
  steps: string[];
  faq: { q: string; a: string }[];
  closing: string;
};
```

Replace `content.ts` whole with `editFile` `{"path": "content.ts", "content": "export const CONTENT = {…};"}` matching this type; keep `Body.tsx` unless you want a different layout.
