import { Markdown } from "@/components/proposal/Markdown";
import type { TimelineSection as TimelineSectionData } from "@/lib/schema/sections";
import { SectionHeading, SectionShell } from "./SectionShell";

export function TimelineSection({ section }: { section: TimelineSectionData }) {
  return (
    <SectionShell id={section.id} type={section.type}>
      <SectionHeading>{section.heading}</SectionHeading>
      {section.intro ? <Markdown className="mb-10">{section.intro}</Markdown> : null}

      <ol className="relative">
        {section.milestones.map((milestone, index) => {
          const isLast = index === section.milestones.length - 1;
          return (
            <li key={milestone.id} className="relative flex gap-6 pb-9 last:pb-0">
              <div className="flex flex-col items-center">
                <span
                  aria-hidden
                  className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-accent ring-4 ring-[color-mix(in_srgb,var(--color-accent)_14%,white)]"
                />
                {!isLast ? <span aria-hidden className="mt-1 w-px flex-1 bg-rule" /> : null}
              </div>
              <div className="pb-1">
                {milestone.durationLabel || milestone.date ? (
                  <p className="mb-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-ink-faint">
                    {milestone.durationLabel ?? milestone.date}
                  </p>
                ) : null}
                <h3 className="text-lg font-semibold leading-snug text-ink">{milestone.label}</h3>
                {milestone.description ? (
                  <p className="mt-2 leading-relaxed text-ink-soft">{milestone.description}</p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </SectionShell>
  );
}
