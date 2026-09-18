import { formatDuration, type ProposalAnalytics } from "@/lib/analytics-queries";

export function AnalyticsSummary({ analytics }: { analytics: ProposalAnalytics }) {
  const tiles = [
    { label: "Page views", value: compact(analytics.pageViews) },
    { label: "Unique visitors", value: compact(analytics.uniqueVisitors) },
    { label: "Time on proposal", value: formatDuration(analytics.totalEngagedMs) },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {tiles.map((tile) => (
        <div key={tile.label} className="rounded-xl border border-rule bg-surface px-5 py-4">
          <p className="text-sm text-ink-faint">{tile.label}</p>
          {/* Proportional figures: tabular-nums makes standalone values look loose. */}
          <p className="mt-1.5 text-2xl font-semibold text-ink">{tile.value}</p>
        </div>
      ))}
    </div>
  );
}

function compact(value: number): string {
  return value >= 10_000 ? `${(value / 1000).toFixed(1)}K` : value.toLocaleString("en-US");
}
