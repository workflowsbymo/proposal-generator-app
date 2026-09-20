import { Fraunces, Inter } from "next/font/google";

/**
 * Two families, no more. Fraunces carries headings — it has the weight and
 * slight letterpress character of a letterhead. Inter carries body copy, UI
 * and figures.
 *
 * The proposal theme's `fontFamily` field is deliberately ignored for
 * rendering: a per-proposal typeface picker would put a third and fourth
 * family on the page. The field stays in the schema so stored proposals keep
 * validating.
 */
export const serifFont = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif",
});

export const sansFont = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

export const fontVariables = `${serifFont.variable} ${sansFont.variable}`;
