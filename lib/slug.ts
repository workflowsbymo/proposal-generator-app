import { customAlphabet } from "nanoid";
import slugify from "slugify";

// Ambiguous characters (0/O, 1/I/l) removed so a slug can be read aloud or
// retyped from a screenshot without errors.
const nanoid = customAlphabet("23456789abcdefghijkmnpqrstuvwxyz", 10);

export function generateSlug(title: string): string {
  const base = slugify(title, { lower: true, strict: true }).slice(0, 60);
  const suffix = nanoid();
  return base ? `${base}-${suffix}` : suffix;
}
