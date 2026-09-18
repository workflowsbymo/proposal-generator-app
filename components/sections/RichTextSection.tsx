import { Markdown } from "@/components/proposal/Markdown";
import type { RichTextSection as RichTextSectionData } from "@/lib/schema/sections";
import { SectionHeading, SectionShell } from "./SectionShell";

export function RichTextSection({
  section,
  tone = "default",
}: {
  section: RichTextSectionData;
  tone?: "default" | "tint";
}) {
  if (section.imageUrl) {
    return (
      <SectionShell id={section.id} type={section.type} tone={tone} width="wide">
        <div className="grid gap-10 sm:grid-cols-[1fr_17rem] sm:items-start sm:gap-14">
          <div>
            <SectionHeading eyebrow={section.eyebrow}>{section.heading}</SectionHeading>
            <Markdown>{section.body}</Markdown>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={section.imageUrl} alt="" className="w-full rounded-xl object-cover" />
        </div>
      </SectionShell>
    );
  }

  return (
    <SectionShell id={section.id} type={section.type} tone={tone}>
      <SectionHeading eyebrow={section.eyebrow}>{section.heading}</SectionHeading>
      <Markdown>{section.body}</Markdown>
    </SectionShell>
  );
}
