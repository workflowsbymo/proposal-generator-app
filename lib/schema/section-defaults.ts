import { SECTION_TYPE_LABELS, type Section, type SectionType } from "./sections";

/**
 * Seeds a new section with structure only — a real heading taken from the
 * section's own name, and blank fields for everything the user or the model
 * will write. Deliberately no placeholder prose, matching the rule that
 * generated content never contains filler either.
 */

/** Headings that read as document headings rather than editor labels. */
const DEFAULT_HEADINGS: Partial<Record<SectionType, string>> = {
  rich_text: "New section",
  feature_grid: "How We'll Work Together",
  scope_of_work: "Scope of Work",
  deliverables: "What You Receive",
  timeline: "Timeline",
  team: "Who You'll Work With",
  case_studies: "Comparable Work",
  testimonials: "What Clients Say",
  pricing_table: "Investment",
  terms: "Terms & Conditions",
  signature_block: "Accept This Proposal",
  payment: "Payment Schedule",
};

const DEFAULT_CONSENT_TEXT =
  "By typing my name and signing below, I agree to the scope, pricing, and terms described in this proposal, and I confirm I am authorised to enter into this agreement on behalf of my organisation.";

function headingFor(type: SectionType): string {
  return DEFAULT_HEADINGS[type] ?? SECTION_TYPE_LABELS[type];
}

/** Section ids double as analytics and comment anchors, so they must be unique. */
function uniqueId(type: SectionType, existingIds: string[]): string {
  const base = type.replace(/_/g, "-");
  if (!existingIds.includes(base)) return base;
  let suffix = 2;
  while (existingIds.includes(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}

export function createEmptySection(
  type: SectionType,
  { existingIds, proposalTitle }: { existingIds: string[]; proposalTitle: string }
): Section {
  const id = uniqueId(type, existingIds);
  const heading = headingFor(type);
  const rowId = `${id}-1`;

  switch (type) {
    case "cover":
      return { id, type, headline: proposalTitle };
    case "rich_text":
      return { id, type, heading, body: "" };
    case "feature_grid":
      return { id, type, heading, items: [{ id: rowId, title: "" }] };
    case "scope_of_work":
      return { id, type, heading, items: [{ id: rowId, title: "" }] };
    case "deliverables":
      return { id, type, heading, items: [{ id: rowId, title: "" }] };
    case "timeline":
      return { id, type, heading, milestones: [{ id: rowId, label: "" }] };
    case "team":
      return { id, type, heading, members: [{ id: rowId, name: "", role: "" }] };
    case "case_studies":
      return {
        id,
        type,
        heading,
        cases: [{ id: rowId, client: "", challenge: "", result: "" }],
      };
    case "testimonials":
      return { id, type, heading, quotes: [{ id: rowId, quote: "", author: "" }] };
    case "pricing_table":
      return {
        id,
        type,
        heading,
        items: [
          {
            id: rowId,
            name: "",
            quantity: 1,
            unitPrice: 0,
            optional: false,
            defaultSelected: true,
          },
        ],
      };
    case "terms":
      return { id, type, heading, body: "" };
    case "signature_block":
      return {
        id,
        type,
        heading,
        consentText: DEFAULT_CONSENT_TEXT,
        requireTypedEmail: true,
        allowDecline: true,
      };
    case "payment":
      return { id, type, heading, schedule: [{ id: rowId, label: "" }] };
  }
}
