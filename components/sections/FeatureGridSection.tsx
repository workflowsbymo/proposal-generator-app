import { Markdown } from "@/components/proposal/Markdown";
import type { FeatureGridSection as FeatureGridSectionData } from "@/lib/schema/sections";
import { SectionHeading, SectionShell } from "./SectionShell";

export function FeatureGridSection({ section }: { section: FeatureGridSectionData }) {
  return (
    <SectionShell id={section.id} type={section.type} width="wide">
      <SectionHeading>{section.heading}</SectionHeading>
      {section.intro ? <Markdown className="mb-12 max-w-[44rem]">{section.intro}</Markdown> : null}

      <div className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
        {section.items.map((item) => (
          <div key={item.id}>
            <div aria-hidden className="mb-4 h-[2px] w-8 bg-accent" />
            <h3 className="text-lg font-semibold leading-snug text-ink">{item.title}</h3>
            {item.description ? (
              <p className="mt-2.5 leading-relaxed text-ink-soft">{item.description}</p>
            ) : null}
          </div>
        ))}
      </div>
    </SectionShell>
  );
}
