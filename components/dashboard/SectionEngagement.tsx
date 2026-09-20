import { formatDuration, type SectionEngagement as SectionEngagementData } from "@/lib/analytics-queries";

/**
 * One series of magnitudes, so: sequential blue, no legend box (the heading says
 * what's plotted), value direct-labelled at the bar tip, recessive chrome.
 */
export function SectionEngagement({ sections }: { sections: SectionEngagementData[] }) {
  const max = Math.max(...sections.map((section) => section.totalMs), 1);
  const anyEngagement = sections.some((section) => section.totalMs > 0);

  return (
    <section className="rounded-2xl border border-rule bg-paper p-6">
      <header className="mb-1">
        <h2 className="font-semibold text-ink">Attention by section</h2>
        <p className="mt-1 text-sm text-ink-faint">
          Total time this proposal was on screen, section by section.
        </p>
      </header>

      {anyEngagement ? (
        <ul className="mt-6 space-y-3.5">
          {sections.map((section) => {
            const percent = (section.totalMs / max) * 100;
            return (
              <li key={section.sectionId}>
                <div className="mb-1.5 flex items-baseline justify-between gap-4">
                  <span className="truncate text-sm text-ink-soft">{section.label}</span>
                  <span className="shrink-0 text-sm tabular-nums text-ink-faint">
                    {section.totalMs > 0 ? formatDuration(section.totalMs) : "—"}
                    {section.views > 0 ? (
                      <span className="text-viz-muted"> · {section.views}×</span>
                    ) : null}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-sm bg-viz-track">
                  <div
                    className="h-full rounded-r-[4px] bg-viz-fill"
                    style={{ width: `${Math.max(percent, section.totalMs > 0 ? 2 : 0)}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-6 rounded-lg bg-paper-sunk px-4 py-6 text-center text-sm text-ink-faint">
          No section engagement yet. This fills in once the client opens the proposal.
        </p>
      )}
    </section>
  );
}
