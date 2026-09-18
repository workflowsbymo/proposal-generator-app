import Link from "next/link";
import { loadThreads, unresolvedCount } from "@/lib/comments";
import type { Section } from "@/lib/schema/sections";
import { SECTION_TYPE_LABELS } from "@/lib/schema/sections";

/** Read-only overview. Posting and resolving happen in the section editor. */
export async function CommentsSummary({
  proposalId,
  sections,
}: {
  proposalId: string;
  sections: Section[];
}) {
  const threads = await loadThreads(proposalId, "owner");

  if (!threads.length) {
    return (
      <section className="rounded-2xl border border-rule bg-surface p-6">
        <h2 className="font-semibold text-ink">Comments</h2>
        <p className="mt-2 text-sm text-ink-faint">
          No comments yet. Open{" "}
          <Link
            href={`/dashboard/proposals/${proposalId}/edit`}
            className="underline underline-offset-2 hover:text-ink"
          >
            the section editor
          </Link>{" "}
          to leave an internal note or a comment your client can see.
        </p>
      </section>
    );
  }

  const sectionTitle = (sectionId: string | null): string => {
    const section = sections.find((entry) => entry.id === sectionId);
    if (!section) return "Whole proposal";
    if ("heading" in section && section.heading) return section.heading;
    if (section.type === "cover") return section.headline;
    return SECTION_TYPE_LABELS[section.type];
  };

  const open = unresolvedCount(threads);
  const internal = threads.filter((thread) => thread.visibility === "INTERNAL").length;

  return (
    <section className="rounded-2xl border border-rule bg-surface p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold text-ink">Comments</h2>
          <p className="mt-1 text-sm text-ink-faint">
            {threads.length} {threads.length === 1 ? "thread" : "threads"} · {open} open ·{" "}
            {internal} internal
          </p>
        </div>
        <Link
          href={`/dashboard/proposals/${proposalId}/edit`}
          className="rounded-full border border-rule-strong px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-tint"
        >
          Open in editor
        </Link>
      </div>

      <ul className="mt-5 divide-y divide-rule border-t border-rule">
        {threads.map((thread) => (
          <li key={thread.id} className="py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-ink">{thread.authorName}</span>
              <span className="text-xs text-ink-faint">on {sectionTitle(thread.sectionId)}</span>
              {thread.visibility === "INTERNAL" ? (
                <span className="rounded-full bg-[#fffbeb] px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-[#92400e]">
                  Internal
                </span>
              ) : (
                <span className="rounded-full bg-[#eff6ff] px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-[#1d4ed8]">
                  Client-visible
                </span>
              )}
              {thread.resolvedAt ? (
                <span className="rounded-full bg-[#f0fdf4] px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-[#15803d]">
                  Resolved
                </span>
              ) : null}
            </div>
            <p
              className={`mt-1 line-clamp-2 text-[0.95rem] leading-relaxed ${
                thread.resolvedAt ? "text-ink-faint" : "text-ink-soft"
              }`}
            >
              {thread.body}
            </p>
            {thread.replies.length ? (
              <p className="mt-1 text-xs text-ink-faint">
                {thread.replies.length} {thread.replies.length === 1 ? "reply" : "replies"}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
