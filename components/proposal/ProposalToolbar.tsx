"use client";

export function ProposalToolbar({ companyName }: { companyName?: string }) {
  return (
    <div className="no-print sticky top-0 z-20 border-b border-rule bg-[rgba(255,255,255,0.82)] backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[54rem] items-center justify-between gap-4 px-6 py-3">
        <p className="truncate text-sm font-medium text-ink-soft">{companyName ?? "Proposal"}</p>
        <button
          type="button"
          onClick={() => window.print()}
          className="shrink-0 rounded-full border border-rule-strong px-4 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-tint"
        >
          Download PDF
        </button>
      </div>
    </div>
  );
}
