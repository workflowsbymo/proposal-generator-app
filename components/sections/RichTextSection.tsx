import { Markdown } from "@/components/proposal/Markdown";
import type { RichTextSection as RichTextSectionData } from "@/lib/schema/sections";
import { SectionHeading, SectionShell } from "./SectionShell";

/**
 * The narrative workhorse. The schema still carries an `eyebrow` field, but it
 * is deliberately not rendered: a tracked-out label above every heading is the
 * tell this design avoids. The heading carries the section on its own.
 */
export function RichTextSection({ section }: { section: RichTextSectionData }) {
  if (section.imageUrl) {
    return (
      <SectionShell id={section.id} type={section.type} width="wide">
        <div className="grid gap-10 sm:grid-cols-[1fr_16rem] sm:items-start sm:gap-14">
          <div>
            <SectionHeading>{section.heading}</SectionHeading>
            <Markdown>{section.body}</Markdown>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={section.imageUrl} alt="" className="w-full object-cover" />
        </div>
      </SectionShell>
    );
  }

  return (
    <SectionShell id={section.id} type={section.type}>
      <SectionHeading>{section.heading}</SectionHeading>
      <Markdown>{section.body}</Markdown>
    </SectionShell>
  );
}
