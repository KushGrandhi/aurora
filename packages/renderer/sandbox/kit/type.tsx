import type { JSX, ReactNode } from "react";
import { useFluidCss } from "./fluid-parts.tsx";

type Size = "hero" | "title" | "headline" | "body" | "caption";
const TAG: Record<Size, "h1" | "h2" | "h3" | "p"> = { hero: "h1", title: "h2", headline: "h3", body: "p", caption: "p" };

/**
 * Type set the way Apple sets it: tracking and line height change with the size. Big type is tight (hero −0.03em,
 * line height 1.05), body is neutral (17px, 1.5) and captions open slightly (+0.01em). Headings wrap balanced. Display
 * sizes use the view's display font, body and caption its body font. `as` picks the element (default by size: hero h1,
 * title h2, headline h3, else p). `className` utilities override the defaults (colour, margins…).
 */
export function Display({ as, size, children, className = "" }: { as?: "h1" | "h2" | "h3" | "p"; size: Size; children: ReactNode; className?: string }): JSX.Element {
  useFluidCss();
  const Tag = as ?? TAG[size];
  return <Tag data-kit-display={size} className={`kit-d kit-d-${size} ${className}`.trim()}>{children}</Tag>;
}
