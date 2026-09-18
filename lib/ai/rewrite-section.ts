import { z } from "zod";
import { PROPOSAL_WRITING_RULES, callStructured } from "./client";
import { SECTION_SCHEMAS, SECTION_TYPE_LABELS, type Section } from "@/lib/schema/sections";

const SYSTEM_PROMPT = `You are a senior proposal writer revising one section of a client proposal that has already been written.

You receive the section as JSON and an instruction describing how to change it. You return the revised section as JSON.

## Revision rules

- Return the same section type and the same section id you were given. Never change either.
- Keep the same overall structure: the same kinds of fields, and a similar number of list items unless the instruction explicitly asks you to add or cut items.
- Change only what the instruction asks for. Wording not covered by the instruction stays as it is.
- Preserve every concrete fact: prices, dates, durations, names, quantities, metrics. Do not round, restate, or "improve" a number unless the instruction is specifically about pricing or scheduling.
- If the section is blank and the instruction asks you to write it, write it from the surrounding proposal context you were given — never from assumption.
- If the instruction would require inventing a fact you have not been given, do the rest of the instruction and leave that part out.

${PROPOSAL_WRITING_RULES}`;

function buildMessage({
  section,
  instruction,
  proposalTitle,
  clientLabel,
  currency,
}: {
  section: Section;
  instruction: string;
  proposalTitle: string;
  clientLabel: string | null;
  currency: string;
}): string {
  const context = [
    `Proposal: ${proposalTitle}`,
    clientLabel ? `Client: ${clientLabel}` : null,
    `Currency: ${currency}`,
    `Section type: ${section.type} (${SECTION_TYPE_LABELS[section.type]})`,
  ]
    .filter(Boolean)
    .join("\n");

  return `${context}

Instruction: ${instruction}

The section to revise:
${JSON.stringify(section, null, 2)}`;
}

export async function rewriteSection(input: {
  section: Section;
  instruction: string;
  proposalTitle: string;
  clientLabel: string | null;
  currency: string;
}): Promise<Section> {
  // Only this section's own type, never the 13-way union: the union makes the
  // compiled grammar far larger than it needs to be, and the type is already
  // known here. It also means the model cannot change the type.
  const schema = SECTION_SCHEMAS[input.section.type];

  const result = await callStructured({
    system: SYSTEM_PROMPT,
    userMessage: buildMessage(input),
    schema: z.object({ section: schema }),
    maxTokens: 8000,
    subject: "section",
  });

  // The id is not the model's to change — a different one would orphan the
  // section's analytics and comments.
  return { ...(result.section as Section), id: input.section.id } as Section;
}
