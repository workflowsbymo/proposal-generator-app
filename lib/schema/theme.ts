import { z } from "zod";

export const FONT_FAMILIES = ["inter", "lora", "playfair", "roboto_slab", "system"] as const;

export const ThemeSchema = z.object({
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "accentColor must be a 6-digit hex colour, e.g. #2563eb"),
  logoUrl: z.string().url().optional(),
  fontFamily: z.enum(FONT_FAMILIES).default("inter"),
  companyName: z.string().optional(),
});

export type Theme = z.infer<typeof ThemeSchema>;

export const DEFAULT_THEME: Theme = {
  accentColor: "#2563eb",
  fontFamily: "inter",
};
