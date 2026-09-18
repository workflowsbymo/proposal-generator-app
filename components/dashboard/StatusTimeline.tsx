type Step = { label: string; at: Date | null };

export function StatusTimeline({
  createdAt,
  sentAt,
  firstViewedAt,
  acceptedAt,
  declinedAt,
}: {
  createdAt: Date;
  sentAt: Date | null;
  firstViewedAt: Date | null;
  acceptedAt: Date | null;
  declinedAt: Date | null;
}) {
  const steps: Step[] = [
    { label: "Created", at: createdAt },
    { label: "Sent", at: sentAt },
    { label: "Viewed", at: firstViewedAt },
    declinedAt
      ? { label: "Declined", at: declinedAt }
      : { label: "Accepted", at: acceptedAt },
  ];

  return (
    <section className="rounded-2xl border border-rule bg-surface p-6">
      <h2 className="font-semibold text-ink">Progress</h2>
      <ol className="mt-5 grid gap-5 sm:grid-cols-4">
        {steps.map((step) => {
          const done = Boolean(step.at);
          return (
            <li key={step.label}>
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden
                  className={`h-2 w-2 rounded-full ${done ? "bg-viz-fill" : "bg-rule-strong"}`}
                />
                <span
                  className={`text-sm font-medium ${done ? "text-ink" : "text-ink-faint"}`}
                >
                  {step.label}
                </span>
              </div>
              <p className="mt-1.5 pl-[18px] text-sm text-ink-faint">
                {step.at
                  ? step.at.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "—"}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
