import { Markdown } from "@/components/proposal/Markdown";
import type { TermsSection as TermsSectionData } from "@/lib/schema/sections";
import { SectionHeading, SectionShell } from "./SectionShell";

export function TermsSection({ section }: { section: TermsSectionData }) {
  return (
    <SectionShell id={section.id} type={section.type}>
      <SectionHeading>{section.heading}</SectionHeading>
      <Markdown className="text-[0.95rem]">{section.body}</Markdown>
    </SectionShell>
  );
}
