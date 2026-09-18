import "dotenv/config";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";
import { createProposal } from "../lib/create-proposal";
import { formatZodError } from "../lib/schema/proposal-content";

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error("Usage: npm run create-proposal -- path/to/content.json");
    process.exit(1);
  }

  const absolute = resolve(process.cwd(), filePath);

  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(absolute, "utf8"));
  } catch (error) {
    console.error(`Could not read JSON from ${absolute}`);
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }

  try {
    const proposal = await createProposal(parsed);
    console.log(`\nCreated proposal "${proposal.title}" (${proposal.id})\n`);
    console.log(`  Dashboard: ${proposal.dashboardUrl}`);
    console.log(`  Public:    ${proposal.publicUrl}\n`);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error("\nProposal content failed validation:\n");
      console.error(formatZodError(error));
      console.error("");
      process.exit(1);
    }
    throw error;
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    const { prisma } = await import("../lib/db");
    await prisma.$disconnect();
  });
