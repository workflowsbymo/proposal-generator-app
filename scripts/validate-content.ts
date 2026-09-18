import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";
import { CreateProposalInputSchema, formatZodError } from "../lib/schema/proposal-content";

/** Checks a proposal JSON file against the schema without touching the database. */
const filePath = process.argv[2];
if (!filePath) {
  console.error("Usage: npm run validate-content -- path/to/content.json");
  process.exit(1);
}

const absolute = resolve(process.cwd(), filePath);

try {
  const parsed = CreateProposalInputSchema.parse(
    JSON.parse(readFileSync(absolute, "utf8"))
  );
  const types = parsed.content.sections.map((section) => section.type);
  console.log(`\n✔ Valid — "${parsed.title}"`);
  console.log(`  ${parsed.content.sections.length} sections: ${types.join(", ")}\n`);
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error("\n✖ Validation failed:\n");
    console.error(formatZodError(error));
    console.error("");
    process.exit(1);
  }
  throw error;
}
