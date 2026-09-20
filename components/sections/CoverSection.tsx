import type { CoverSection as CoverSectionData } from "@/lib/schema/sections";
import type { Theme } from "@/lib/schema/theme";

/**
 * The container structure here mirrors SectionShell exactly — unpadded section,
 * then one `max-w-[52rem] px-7 sm:px-10` box. Padding the section instead would
 * sit outside the max-width box and shift the cover's left margin away from
 * every following section.
 */
export function CoverSection({ section, theme }: { section: CoverSectionData; theme: Theme }) {
  return (
    <section
      data-section-id={section.id}
      data-section-type={section.type}
      className="proposal-section print-block bg-paper"
    >
      <div className="mx-auto flex min-h-[68vh] w-full max-w-[52rem] flex-col justify-between px-7 py-12 sm:px-10 sm:py-16">
        <div>
          {theme.logoUrl ? (
            // Proposal logos are arbitrary remote URLs of unknown dimensions, so
            // a plain img avoids next/image's required width/height guessing.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={theme.logoUrl}
              alt={theme.companyName ?? "Logo"}
              className="h-10 w-auto object-contain"
            />
          ) : theme.companyName ? (
            <p className="font-serif text-[length:var(--text-lead)] text-ink">
              {theme.companyName}
            </p>
          ) : null}
        </div>

        <div className="py-14 sm:py-20">
          <h1 className="max-w-[30ch] text-[length:var(--text-figure)] leading-[1.06] text-ink sm:text-[length:var(--text-display)]">
            {section.headline}
          </h1>
          {section.subheadline ? (
            <p className="mt-7 max-w-[54ch] text-[length:var(--text-lead)] leading-[1.55] text-ink-soft">
              {section.subheadline}
            </p>
          ) : null}
        </div>

        <dl className="grid gap-y-5 border-t border-rule pt-8 sm:grid-cols-3 sm:gap-x-10">
          {section.clientName ? (
            <CoverMeta label="Prepared for" value={section.clientName} />
          ) : null}
          {section.preparedBy ? (
            <CoverMeta label="Prepared by" value={section.preparedBy} />
          ) : null}
          {section.date ? <CoverMeta label="Date" value={section.date} /> : null}
        </dl>
      </div>
    </section>
  );
}

function CoverMeta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[length:var(--text-meta)] text-ink-faint">{label}</dt>
      <dd className="mt-1 text-[length:var(--text-body)] text-ink">{value}</dd>
    </div>
  );
}
