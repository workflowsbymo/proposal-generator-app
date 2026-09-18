import type { CoverSection as CoverSectionData } from "@/lib/schema/sections";
import type { Theme } from "@/lib/schema/theme";

export function CoverSection({ section, theme }: { section: CoverSectionData; theme: Theme }) {
  return (
    <section
      data-section-id={section.id}
      data-section-type={section.type}
      className="proposal-section print-block relative flex min-h-[88vh] flex-col justify-between overflow-hidden bg-surface px-6 py-14 sm:min-h-screen sm:px-12 sm:py-16"
    >
      {section.backgroundImageUrl ? (
        <div
          aria-hidden
          className="absolute inset-0 bg-cover bg-center opacity-[0.07]"
          style={{ backgroundImage: `url(${section.backgroundImageUrl})` }}
        />
      ) : null}

      <div className="relative flex items-center justify-between gap-6">
        {theme.logoUrl ? (
          // Proposal logos are arbitrary remote URLs of unknown dimensions, so
          // a plain img avoids next/image's required width/height guessing.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={theme.logoUrl}
            alt={theme.companyName ?? "Logo"}
            className="h-9 w-auto object-contain sm:h-11"
          />
        ) : theme.companyName ? (
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-ink">
            {theme.companyName}
          </p>
        ) : (
          <span />
        )}
        {section.date ? (
          <p className="text-sm text-ink-faint">{section.date}</p>
        ) : null}
      </div>

      <div className="relative max-w-[52rem] py-16">
        <div aria-hidden className="mb-10 h-[3px] w-16 bg-accent" />
        <h1 className="text-[2.5rem] font-semibold leading-[1.08] tracking-[-0.02em] text-ink sm:text-[4rem]">
          {section.headline}
        </h1>
        {section.subheadline ? (
          <p className="mt-7 max-w-[38rem] text-lg leading-relaxed text-ink-soft sm:text-xl">
            {section.subheadline}
          </p>
        ) : null}
      </div>

      <div className="relative flex flex-wrap gap-x-14 gap-y-6 border-t border-rule pt-8">
        {section.clientName ? (
          <CoverMeta label="Prepared for" value={section.clientName} />
        ) : null}
        {section.preparedBy ? (
          <CoverMeta label="Prepared by" value={section.preparedBy} />
        ) : null}
      </div>
    </section>
  );
}

function CoverMeta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mb-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-ink-faint">
        {label}
      </p>
      <p className="text-base font-medium text-ink">{value}</p>
    </div>
  );
}
