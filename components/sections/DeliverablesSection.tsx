import { Markdown } from "@/components/proposal/Markdown";
import type { DeliverablesSection as DeliverablesSectionData } from "@/lib/schema/sections";
import { SectionHeading, SectionShell } from "./SectionShell";

export function DeliverablesSection({ section }: { section: DeliverablesSectionData }) {
  return (
    <SectionShell id={section.id} type={section.type} tone="tint">
      <SectionHeading>{section.heading}</SectionHeading>
      {section.intro ? <Markdown className="mb-10">{section.intro}</Markdown> : null}

      <ul className="space-y-5">
        {section.items.map((item) => (
          <li key={item.id} className="flex gap-4">
            <span
              aria-hidden
              className="accent-wash-strong mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
            >
              <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor">
                <path
                  d="M2.5 6.2l2.2 2.2 4.8-4.8"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-accent"
                />
              </svg>
            </span>
            <div>
              <p className="font-medium leading-snug text-ink">{item.title}</p>
              {item.description ? (
                <p className="mt-1.5 leading-relaxed text-ink-soft">{item.description}</p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}
