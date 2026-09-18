import { z } from "zod";
import { SECTION_TYPES, SectionSchema } from "./sections";

/** What the user fills in on the New proposal screen. Only four fields are required. */
export const ProposalBriefSchema = z.object({
  clientName: z.string().trim().min(1, "Who is this proposal for?"),
  clientCompany: z.string().trim().optional(),
  clientEmail: z.string().trim().email().optional().or(z.literal("")),
  projectTitle: z.string().trim().min(1, "Give the project a name"),
  projectDescription: z
    .string()
    .trim()
    .min(40, "A few sentences about the work makes a much better proposal"),
  clientProblem: z.string().trim().optional(),
  deliverables: z.string().trim().optional(),
  pricingNotes: z.string().trim().optional(),
  timelineNotes: z.string().trim().optional(),
  currency: z.string().length(3).default("USD"),
  tone: z.enum(["professional", "warm", "confident", "concise"]).default("professional"),
});

export type ProposalBrief = z.infer<typeof ProposalBriefSchema>;
export type ProposalBriefInput = z.input<typeof ProposalBriefSchema>;

/**
 * Phase one of generation: which sections this proposal needs, in order.
 *
 * Deliberately tiny — an enum plus three short strings per entry — so the
 * compiled grammar stays small. The section bodies are written in phase two,
 * one call per section against that single type's schema.
 */
export const OutlineEntrySchema = z.object({
  id: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, "Section ids are lowercase, hyphenated"),
  type: z.enum(SECTION_TYPES),
  heading: z.string().min(1),
  /** One line telling the section writer what this section must accomplish. */
  purpose: z.string().min(1),
});

export type OutlineEntry = z.infer<typeof OutlineEntrySchema>;

export const ProposalOutlineSchema = z.object({
  title: z.string().min(1),
  sections: z.array(OutlineEntrySchema).min(6).max(20),
});

export type ProposalOutline = z.infer<typeof ProposalOutlineSchema>;

/** The assembled result handed back to the route. */
export const GeneratedProposalSchema = z.object({
  title: z.string().min(1),
  sections: z.array(SectionSchema).min(6),
});

export type GeneratedProposal = z.infer<typeof GeneratedProposalSchema>;
