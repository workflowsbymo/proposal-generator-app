import type { Theme } from "./schema/theme";

/**
 * Font stacks are plain CSS (see globals.css) rather than next/font, so
 * rendering never depends on fetching font files at build time. Each stack
 * names the preferred face first and degrades to a similar widely-installed one.
 */
export const appFontClass = "ff-sans";

export function fontClassFor(fontFamily: Theme["fontFamily"]): string {
  switch (fontFamily) {
    case "lora":
      return "ff-lora";
    case "playfair":
      return "ff-playfair";
    case "roboto_slab":
      return "ff-slab";
    case "system":
    case "inter":
    default:
      return "ff-sans";
  }
}
