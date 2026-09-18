import { Markdown } from "@/components/proposal/Markdown";
import type { ScopeOfWorkSection as ScopeOfWorkSectionData } from "@/lib/schema/sections";
import { SectionHeading, SectionShell } from "./SectionShell";

export function ScopeOfWorkSection({ section }: { section: ScopeOfWorkSectionData }) {
  return (
    <SectionShell id={section.id} type={section.type}>
      <SectionHeading>{section.heading}</SectionHeading>
      {section.intro ? <Markdown className="mb-10">{section.intro}</Markdown> : null}

      <ol className="divide-y divide-rule border-t border-rule">
        {section.items.map((item, index) => (
          <li key={item.id} className="flex gap-6 py-7">
            <span className="mt-0.5 shrink-0 text-sm font-semibold tabular-nums text-accent">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div>
              <h3 className="text-lg font-semibold leading-snug text-ink">{item.title}</h3>
              {item.description ? (
                <p className="mt-2 leading-relaxed text-ink-soft">{item.description}</p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </SectionShell>
  );
}
