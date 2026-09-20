"use client";

/**
 * Deliberately anonymous: the cover carries the sender's identity, so repeating
 * the company name here just doubled it.
 */
export function ProposalToolbar() {
  return (
    <div className="no-print border-b border-rule bg-paper">
      <div className="mx-auto flex w-full max-w-[52rem] justify-end px-7 py-3.5 sm:px-10">
        <button
          type="button"
          onClick={() => window.print()}
          className="text-[length:var(--text-meta)] text-ink-faint underline-offset-4 transition-colors hover:text-ink hover:underline"
        >
          Download PDF
        </button>
      </div>
    </div>
  );
}
