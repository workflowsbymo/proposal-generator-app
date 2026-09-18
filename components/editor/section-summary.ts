import { formatMoney } from "@/lib/pricing";
import type { Section } from "@/lib/schema/sections";

export type SummaryField = { label: string; value: string };

function joinRows(rows: (string | undefined)[][]): string {
  return rows
    .map((parts) => parts.filter((part) => part && part.trim().length).join(" — "))
    .filter((line) => line.length)
    .join("\n");
}

/** Flattens any section type into labelled text, for the list and rewrite preview. */
export function summarizeSection(section: Section, currency = "USD"): SummaryField[] {
  switch (section.type) {
    case "cover":
      return [
        { label: "Headline", value: section.headline },
        { label: "Subheadline", value: section.subheadline ?? "" },
        { label: "Prepared for", value: section.clientName ?? "" },
      ];
    case "rich_text":
      return [
        { label: "Heading", value: section.heading },
        { label: "Body", value: section.body },
      ];
    case "feature_grid":
    case "scope_of_work":
    case "deliverables":
      return [
        { label: "Heading", value: section.heading },
        { label: "Intro", value: section.intro ?? "" },
        {
          label: "Items",
          value: joinRows(section.items.map((item) => [item.title, item.description])),
        },
      ];
    case "timeline":
      return [
        { label: "Heading", value: section.heading },
        { label: "Intro", value: section.intro ?? "" },
        {
          label: "Milestones",
          value: joinRows(
            section.milestones.map((milestone) => [
              milestone.durationLabel ?? milestone.date,
              milestone.label,
              milestone.description,
            ])
          ),
        },
      ];
    case "team":
      return [
        { label: "Heading", value: section.heading },
        {
          label: "Members",
          value: joinRows(
            section.members.map((member) => [member.name, member.role, member.bio])
          ),
        },
      ];
    case "case_studies":
      return [
        { label: "Heading", value: section.heading },
        {
          label: "Cases",
          value: joinRows(
            section.cases.map((entry) => [entry.client, entry.challenge, entry.result])
          ),
        },
      ];
    case "testimonials":
      return [
        { label: "Heading", value: section.heading },
        {
          label: "Quotes",
          value: joinRows(section.quotes.map((quote) => [quote.quote, quote.author])),
        },
      ];
    case "pricing_table":
      return [
        { label: "Heading", value: section.heading },
        { label: "Intro", value: section.intro ?? "" },
        {
          label: "Line items",
          value: joinRows(
            section.items.map((item) => [
              item.name,
              formatMoney(item.unitPrice * item.quantity, currency),
              item.optional ? "optional" : undefined,
            ])
          ),
        },
        { label: "Note", value: section.note ?? "" },
      ];
    case "terms":
      return [
        { label: "Heading", value: section.heading },
        { label: "Body", value: section.body },
      ];
    case "signature_block":
      return [
        { label: "Heading", value: section.heading ?? "" },
        { label: "Intro", value: section.intro ?? "" },
        { label: "Consent text", value: section.consentText },
      ];
    case "payment":
      return [
        { label: "Heading", value: section.heading },
        {
          label: "Schedule",
          value: joinRows(
            section.schedule.map((entry) => [
              entry.label,
              entry.amount !== undefined
                ? formatMoney(entry.amount, currency)
                : entry.percentOfTotal !== undefined
                  ? `${entry.percentOfTotal}%`
                  : undefined,
              entry.dueLabel,
            ])
          ),
        },
      ];
  }
}

export function sectionTitle(section: Section): string {
  if (section.type === "cover") return section.headline || "Cover";
  if ("heading" in section && section.heading) return section.heading;
  return "Untitled section";
}

/** First line of real content, for the collapsed row. */
export function sectionPreview(section: Section, currency = "USD"): string {
  const fields = summarizeSection(section, currency);
  const body = fields.find(
    (field) => field.label !== "Heading" && field.value.trim().length
  );
  if (!body) return "";
  const firstLine = body.value.split("\n")[0] ?? "";
  return firstLine.length > 160 ? `${firstLine.slice(0, 160)}…` : firstLine;
}
