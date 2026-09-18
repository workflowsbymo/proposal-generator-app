import { z } from "zod";
import { PROPOSAL_WRITING_RULES, callStructured } from "./client";
import {
  ProposalOutlineSchema,
  type GeneratedProposal,
  type OutlineEntry,
  type ProposalBrief,
  type ProposalOutline,
} from "@/lib/schema/generation";
import { SECTION_SCHEMAS, SECTION_TYPE_LABELS, type Section } from "@/lib/schema/sections";

export { GenerationError } from "./client";

/** How many section calls run at once. Keeps a long proposal quick without stampeding rate limits. */
const SECTION_CONCURRENCY = 4;

const OUTLINE_SYSTEM = `You are a senior proposal writer at a high-end professional services firm. You are planning the structure of one client proposal — not writing it yet.

Return the proposal's title and an ordered list of sections. For each section give its type, its heading as it will appear in the document, and a one-line purpose telling the writer what that section must accomplish for this specific client.

## The structure to follow

Use this order, omitting any section the brief gives you no basis for:

1. cover — the proposal title and a one-sentence framing of the outcome
2. rich_text "Executive Summary" — what they need, what you'll do, what it costs and how long
3. rich_text "Understanding Your Situation" — their problem in their terms
4. rich_text "Our Approach" — how you'll solve it and why this approach suits them
5. scope_of_work — the workstreams
6. deliverables — the tangible artefacts they receive
7. feature_grid "How We'll Work Together" — process, communication, responsibilities
8. timeline — phases with realistic durations
9. feature_grid "Why Work With Us" — differentiators tied to this project
10. team — ONLY if the brief names actual people
11. case_studies — ONLY if the brief provides real past work; never invent clients or results
12. pricing_table — the investment
13. terms — payment terms, scope changes, ownership, cancellation
14. rich_text "Agreement" — what signing commits both sides to
15. signature_block
16. payment — the payment schedule
17. rich_text "Next Steps" — three or fewer concrete actions

## Rules

- Omit team, case_studies and testimonials unless the brief supplies real people, real past work, or real quotes. Inventing them is worse than leaving them out.
- Section ids: short, lowercase, hyphenated, unique (e.g. "executive-summary", "pricing", "signature").
- The purpose line is instructions for the writer, not prose for the client. Make it specific to this client: name the thing that section has to land.
- Headings are the client-facing wording. Keep them professional and concrete.`;

const SECTION_SYSTEM = `You are a senior proposal writer at a high-end professional services firm, writing ONE section of a proposal that has already been outlined.

You are given the brief, the full outline for context, and the single section to write. Return only that section, as JSON matching the schema you are given.

- Write only the section you were asked for. Do not duplicate what neighbouring sections cover.
- Use the section's stated purpose as your instruction for what it must accomplish.
- Keep the heading you were given unless it is plainly wrong for the content.

${PROPOSAL_WRITING_RULES}

## Section-specific rules

- pricing_table: if the brief gives a budget or rates, build line items that total to it. If it gives none, derive defensible line items from the scope. Mark genuinely discretionary add-ons as optional; keep core work non-optional. Prices are integers in minor units.
- timeline: realistic durations that add up to any deadline in the brief.
- terms: thorough enough to hold up — payment, scope changes, ownership, cancellation.
- signature_block: write consent text that references agreeing to the scope, pricing and terms in this proposal.
- payment: a schedule consistent with the terms section.
- Executive summary under 200 words. Each scope item one or two sentences.`;

function describeBrief(brief: ProposalBrief, companyContext: string | null): string {
  return [
    `Client contact: ${brief.clientName}`,
    brief.clientCompany ? `Client company: ${brief.clientCompany}` : null,
    `Project: ${brief.projectTitle}`,
    `Currency: ${brief.currency}`,
    `Tone: ${brief.tone}`,
    "",
    `What the project involves:\n${brief.projectDescription}`,
    brief.clientProblem ? `\nThe problem they're trying to solve:\n${brief.clientProblem}` : null,
    brief.deliverables ? `\nDeliverables they expect:\n${brief.deliverables}` : null,
    brief.pricingNotes ? `\nPricing and budget:\n${brief.pricingNotes}` : null,
    brief.timelineNotes ? `\nTimeline:\n${brief.timelineNotes}` : null,
    companyContext ? `\nAbout my company (the firm sending this proposal):\n${companyContext}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

async function planOutline(
  brief: ProposalBrief,
  companyContext: string | null
): Promise<ProposalOutline> {
  return callStructured({
    system: OUTLINE_SYSTEM,
    userMessage: `Plan the structure of a proposal from this brief.\n\n${describeBrief(brief, companyContext)}`,
    schema: ProposalOutlineSchema,
    maxTokens: 4000,
    subject: "proposal outline",
  });
}

async function writeSection({
  entry,
  outline,
  briefText,
}: {
  entry: OutlineEntry;
  outline: ProposalOutline;
  briefText: string;
}): Promise<Section> {
  // One type per call, so the compiled grammar stays small.
  const schema = SECTION_SCHEMAS[entry.type];
  const outlineSummary = outline.sections
    .map((section, index) => `${index + 1}. ${section.heading} (${section.type})`)
    .join("\n");

  const result = await callStructured({
    system: SECTION_SYSTEM,
    userMessage: `${briefText}

## The proposal's full outline (for context — do not write these)
${outlineSummary}

## Write this section
Type: ${entry.type} (${SECTION_TYPE_LABELS[entry.type]})
Id: ${entry.id}
Heading: ${entry.heading}
Purpose: ${entry.purpose}`,
    schema: z.object({ section: schema }),
    maxTokens: 4000,
    subject: `${SECTION_TYPE_LABELS[entry.type]} section`,
  });

  // The outline owns ids and ordering; the section writer only supplies content.
  return { ...(result.section as Section), id: entry.id } as Section;
}

/** Runs tasks with a fixed worker count, preserving input order in the results. */
async function mapWithConcurrency<TIn, TOut>(
  items: TIn[],
  limit: number,
  run: (item: TIn, index: number) => Promise<TOut>
): Promise<TOut[]> {
  const results = new Array<TOut>(items.length);
  let next = 0;

  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      results[index] = await run(items[index]!, index);
    }
  });

  await Promise.all(workers);
  return results;
}

export async function generateProposal(
  brief: ProposalBrief,
  companyContext: string | null
): Promise<GeneratedProposal> {
  const briefText = describeBrief(brief, companyContext);
  const outline = await planOutline(brief, companyContext);

  // Ids come from the outline and must be unique — they anchor analytics and comments.
  const seen = new Set<string>();
  const entries = outline.sections.filter((entry) => {
    if (seen.has(entry.id)) return false;
    seen.add(entry.id);
    return true;
  });

  const sections = await mapWithConcurrency(entries, SECTION_CONCURRENCY, (entry) =>
    writeSection({ entry, outline, briefText })
  );

  return { title: outline.title, sections };
}
