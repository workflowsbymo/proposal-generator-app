import { z } from "zod";

/**
 * Thirteen section types cover the seventeen-slot professional proposal outline.
 * Narrative slots (Executive Summary, Understanding the Problem, Proposed
 * Solution, How We'll Work Together, Contract, Next Steps) all render through
 * `rich_text` — the heading carries the semantics, so the AI can produce the
 * full outline without a bespoke component per slot.
 */

const SectionBase = {
  id: z.string().min(1),
};

/**
 * Prose and label fields accept empty strings so a freshly added section can
 * start genuinely blank rather than carrying placeholder text. Substance is
 * enforced by the writing rules in the prompt, not by minimum lengths — a
 * half-written section is a valid work-in-progress state, and the editor has to
 * be able to save one.
 */
const ListItemSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  description: z.string().optional(),
});

export const CoverSectionSchema = z.object({
  ...SectionBase,
  type: z.literal("cover"),
  headline: z.string().min(1),
  subheadline: z.string().optional(),
  clientName: z.string().optional(),
  preparedBy: z.string().optional(),
  date: z.string().optional(),
  backgroundImageUrl: z.string().url().optional(),
});

export const RichTextSectionSchema = z.object({
  ...SectionBase,
  type: z.literal("rich_text"),
  eyebrow: z.string().optional(),
  heading: z.string().min(1),
  body: z.string(),
  imageUrl: z.string().url().optional(),
});

export const FeatureGridSectionSchema = z.object({
  ...SectionBase,
  type: z.literal("feature_grid"),
  heading: z.string().min(1),
  intro: z.string().optional(),
  items: z.array(ListItemSchema).min(1),
});

export const ScopeOfWorkSectionSchema = z.object({
  ...SectionBase,
  type: z.literal("scope_of_work"),
  heading: z.string().min(1),
  intro: z.string().optional(),
  items: z.array(ListItemSchema).min(1),
});

export const DeliverablesSectionSchema = z.object({
  ...SectionBase,
  type: z.literal("deliverables"),
  heading: z.string().min(1),
  intro: z.string().optional(),
  items: z.array(ListItemSchema).min(1),
});

export const TimelineSectionSchema = z.object({
  ...SectionBase,
  type: z.literal("timeline"),
  heading: z.string().min(1),
  intro: z.string().optional(),
  milestones: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string(),
        date: z.string().optional(),
        durationLabel: z.string().optional(),
        description: z.string().optional(),
      })
    )
    .min(1),
});

export const TeamSectionSchema = z.object({
  ...SectionBase,
  type: z.literal("team"),
  heading: z.string().min(1),
  intro: z.string().optional(),
  members: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string(),
        role: z.string(),
        photoUrl: z.string().url().optional(),
        bio: z.string().optional(),
      })
    )
    .min(1),
});

export const CaseStudiesSectionSchema = z.object({
  ...SectionBase,
  type: z.literal("case_studies"),
  heading: z.string().min(1),
  intro: z.string().optional(),
  cases: z
    .array(
      z.object({
        id: z.string().min(1),
        client: z.string(),
        challenge: z.string(),
        solution: z.string().optional(),
        result: z.string(),
        metricValue: z.string().optional(),
        metricLabel: z.string().optional(),
      })
    )
    .min(1),
});

export const TestimonialsSectionSchema = z.object({
  ...SectionBase,
  type: z.literal("testimonials"),
  heading: z.string().min(1),
  intro: z.string().optional(),
  quotes: z
    .array(
      z.object({
        id: z.string().min(1),
        quote: z.string(),
        author: z.string(),
        company: z.string().optional(),
      })
    )
    .min(1),
});

export const PricingItemSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  description: z.string().optional(),
  quantity: z.number().positive(),
  /** Integer minor units (cents). 150000 = $1,500.00 */
  unitPrice: z.number().int(),
  unitLabel: z.string().optional(),
  optional: z.boolean().default(false),
  defaultSelected: z.boolean().default(true),
});

export const PricingTableSectionSchema = z.object({
  ...SectionBase,
  type: z.literal("pricing_table"),
  heading: z.string().min(1),
  intro: z.string().optional(),
  items: z.array(PricingItemSchema).min(1),
  taxRatePercent: z.number().min(0).max(100).optional(),
  taxLabel: z.string().optional(),
  discount: z
    .object({
      kind: z.enum(["percent", "fixed"]),
      /** percent: 0-100. fixed: integer minor units (cents). */
      value: z.number().min(0),
      label: z.string().optional(),
    })
    .optional(),
  note: z.string().optional(),
});

export const TermsSectionSchema = z.object({
  ...SectionBase,
  type: z.literal("terms"),
  heading: z.string().min(1),
  body: z.string(),
});

export const SignatureBlockSectionSchema = z.object({
  ...SectionBase,
  type: z.literal("signature_block"),
  heading: z.string().optional(),
  intro: z.string().optional(),
  consentText: z.string().min(1),
  requireTypedEmail: z.boolean().default(true),
  allowDecline: z.boolean().default(true),
});

export const PaymentSectionSchema = z.object({
  ...SectionBase,
  type: z.literal("payment"),
  heading: z.string().min(1),
  intro: z.string().optional(),
  schedule: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string(),
        description: z.string().optional(),
        /** Integer minor units, when a fixed amount is known up front. */
        amount: z.number().int().optional(),
        /** Or a share of the accepted total, 0-100. */
        percentOfTotal: z.number().min(0).max(100).optional(),
        dueLabel: z.string().optional(),
      })
    )
    .min(1),
  methodsNote: z.string().optional(),
});

export const SectionSchema = z.discriminatedUnion("type", [
  CoverSectionSchema,
  RichTextSectionSchema,
  FeatureGridSectionSchema,
  ScopeOfWorkSectionSchema,
  DeliverablesSectionSchema,
  TimelineSectionSchema,
  TeamSectionSchema,
  CaseStudiesSectionSchema,
  TestimonialsSectionSchema,
  PricingTableSectionSchema,
  TermsSectionSchema,
  SignatureBlockSectionSchema,
  PaymentSectionSchema,
]);

export type Section = z.infer<typeof SectionSchema>;
export type SectionType = Section["type"];

export type CoverSection = z.infer<typeof CoverSectionSchema>;
export type RichTextSection = z.infer<typeof RichTextSectionSchema>;
export type FeatureGridSection = z.infer<typeof FeatureGridSectionSchema>;
export type ScopeOfWorkSection = z.infer<typeof ScopeOfWorkSectionSchema>;
export type DeliverablesSection = z.infer<typeof DeliverablesSectionSchema>;
export type TimelineSection = z.infer<typeof TimelineSectionSchema>;
export type TeamSection = z.infer<typeof TeamSectionSchema>;
export type CaseStudiesSection = z.infer<typeof CaseStudiesSectionSchema>;
export type TestimonialsSection = z.infer<typeof TestimonialsSectionSchema>;
export type PricingTableSection = z.infer<typeof PricingTableSectionSchema>;
export type PricingItem = z.infer<typeof PricingItemSchema>;
export type TermsSection = z.infer<typeof TermsSectionSchema>;
export type SignatureBlockSection = z.infer<typeof SignatureBlockSectionSchema>;
export type PaymentSection = z.infer<typeof PaymentSectionSchema>;

/**
 * Per-type schemas, keyed by type.
 *
 * Generation and rewriting address one section at a time against the entry for
 * its own type. Handing the API the 13-way union instead makes the compiled
 * grammar an order of magnitude bigger — inside an unbounded array the union
 * expands at every position — and the request is rejected outright with
 * "The compiled grammar is too large".
 */
export const SECTION_SCHEMAS = {
  cover: CoverSectionSchema,
  rich_text: RichTextSectionSchema,
  feature_grid: FeatureGridSectionSchema,
  scope_of_work: ScopeOfWorkSectionSchema,
  deliverables: DeliverablesSectionSchema,
  timeline: TimelineSectionSchema,
  team: TeamSectionSchema,
  case_studies: CaseStudiesSectionSchema,
  testimonials: TestimonialsSectionSchema,
  pricing_table: PricingTableSectionSchema,
  terms: TermsSectionSchema,
  signature_block: SignatureBlockSectionSchema,
  payment: PaymentSectionSchema,
} as const satisfies Record<SectionType, z.ZodType>;

export const SECTION_TYPES = [
  "cover",
  "rich_text",
  "feature_grid",
  "scope_of_work",
  "deliverables",
  "timeline",
  "team",
  "case_studies",
  "testimonials",
  "pricing_table",
  "terms",
  "signature_block",
  "payment",
] as const satisfies readonly SectionType[];

/** Human labels for the editor's "add section" menu and the outline sidebar. */
export const SECTION_TYPE_LABELS: Record<SectionType, string> = {
  cover: "Cover",
  rich_text: "Text section",
  feature_grid: "Feature grid",
  scope_of_work: "Scope of work",
  deliverables: "Deliverables",
  timeline: "Timeline",
  team: "Team",
  case_studies: "Case studies",
  testimonials: "Testimonials",
  pricing_table: "Pricing",
  terms: "Terms",
  signature_block: "Signature",
  payment: "Payment",
};
