import { Markdown } from "@/components/proposal/Markdown";
import type { TestimonialsSection as TestimonialsSectionData } from "@/lib/schema/sections";
import { SectionHeading, SectionShell } from "./SectionShell";

export function TestimonialsSection({ section }: { section: TestimonialsSectionData }) {
  return (
    <SectionShell id={section.id} type={section.type} width="wide">
      <SectionHeading>{section.heading}</SectionHeading>
      {section.intro ? <Markdown className="mb-12 max-w-[44rem]">{section.intro}</Markdown> : null}

      <div className="grid gap-8 sm:grid-cols-2">
        {section.quotes.map((quote) => (
          <figure key={quote.id} className="border-l-2 border-accent pl-6">
            <blockquote className="text-[1.05rem] leading-relaxed text-ink">
              {quote.quote}
            </blockquote>
            <figcaption className="mt-4 text-sm text-ink-faint">
              <span className="font-medium text-ink-soft">{quote.author}</span>
              {quote.company ? <span className="block">{quote.company}</span> : null}
            </figcaption>
          </figure>
        ))}
      </div>
    </SectionShell>
  );
}
