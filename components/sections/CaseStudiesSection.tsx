import { Markdown } from "@/components/proposal/Markdown";
import type { CaseStudiesSection as CaseStudiesSectionData } from "@/lib/schema/sections";
import { SectionHeading, SectionShell } from "./SectionShell";

export function CaseStudiesSection({ section }: { section: CaseStudiesSectionData }) {
  return (
    <SectionShell id={section.id} type={section.type} tone="tint" width="wide">
      <SectionHeading>{section.heading}</SectionHeading>
      {section.intro ? <Markdown className="mb-12 max-w-[44rem]">{section.intro}</Markdown> : null}

      <div className="space-y-6">
        {section.cases.map((entry) => (
          <article
            key={entry.id}
            className="rounded-xl border border-rule bg-surface p-7 sm:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-6">
              <h3 className="text-lg font-semibold text-ink">{entry.client}</h3>
              {entry.metricValue ? (
                <div className="text-right">
                  <p className="text-2xl font-semibold leading-none text-accent">
                    {entry.metricValue}
                  </p>
                  {entry.metricLabel ? (
                    <p className="mt-1.5 text-xs uppercase tracking-[0.12em] text-ink-faint">
                      {entry.metricLabel}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            <dl className="mt-6 space-y-4 text-[0.95rem] leading-relaxed">
              <CaseRow label="Challenge" value={entry.challenge} />
              {entry.solution ? <CaseRow label="What we did" value={entry.solution} /> : null}
              <CaseRow label="Result" value={entry.result} emphasis />
            </dl>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}

function CaseRow({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="sm:flex sm:gap-6">
      <dt className="mb-1 shrink-0 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-ink-faint sm:mb-0 sm:w-28 sm:pt-1">
        {label}
      </dt>
      <dd className={emphasis ? "font-medium text-ink" : "text-ink-soft"}>{value}</dd>
    </div>
  );
}
