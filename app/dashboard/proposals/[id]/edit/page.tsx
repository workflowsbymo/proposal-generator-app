import Link from "next/link";
import { notFound } from "next/navigation";
import { CommentsProvider } from "@/components/comments/CommentsProvider";
import { SectionEditor } from "@/components/editor/SectionEditor";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { loadThreads } from "@/lib/comments";
import { prisma } from "@/lib/db";
import { parseProposalContent } from "@/lib/schema/proposal-content";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const proposal = await prisma.proposal.findUnique({
    where: { id },
    select: { title: true },
  });
  return { title: proposal ? `Editing ${proposal.title}` : "Edit proposal" };
}

export default async function EditProposalPage({ params }: PageProps) {
  const { id } = await params;

  const proposal = await prisma.proposal.findUnique({ where: { id } });
  if (!proposal) notFound();

  const content = parseProposalContent(proposal.content);
  const isFinalized = proposal.status === "ACCEPTED" || proposal.status === "DECLINED";

  return (
    <div className="mx-auto max-w-[52rem]">
      <Link
        href={`/dashboard/proposals/${proposal.id}`}
        className="text-sm text-ink-faint transition-colors hover:text-ink"
      >
        ← Back to proposal
      </Link>

      <div className="mt-4 mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-[-0.01em] text-ink">
              {proposal.title}
            </h1>
            <StatusBadge status={proposal.status} />
          </div>
          <p className="mt-1.5 text-[0.95rem] text-ink-faint">
            Reorder, add, or remove sections, and rewrite any of them with AI.
          </p>
        </div>

        <Link
          href={`/p/${proposal.slug}?preview=1`}
          target="_blank"
          className="shrink-0 rounded-full border border-rule-strong bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-tint"
        >
          Preview
        </Link>
      </div>

      {isFinalized ? (
        <p className="mb-6 rounded-xl bg-[#fffbeb] px-4 py-3 text-sm text-[#92400e]">
          This proposal has already been{" "}
          {proposal.status === "ACCEPTED" ? "signed" : "declined"}. Edits are still allowed and go
          live immediately — the client will see the changed document at the same link.
        </p>
      ) : null}

      {/* audience="owner": both internal notes and client-visible comments. */}
      <CommentsProvider
        audience="owner"
        endpoint={`/api/proposals/${proposal.id}/comments`}
        initialThreads={await loadThreads(proposal.id, "owner")}
      >
        <SectionEditor
          proposalId={proposal.id}
          proposalTitle={proposal.title}
          currency={proposal.currency}
          initialSections={content.sections}
        />
      </CommentsProvider>
    </div>
  );
}
