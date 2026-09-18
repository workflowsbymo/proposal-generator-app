import Link from "next/link";
import { notFound } from "next/navigation";
import { AnalyticsSummary } from "@/components/dashboard/AnalyticsSummary";
import { CommentsSummary } from "@/components/dashboard/CommentsSummary";
import { PaymentsPanel } from "@/components/dashboard/PaymentsPanel";
import { CopyLinkButton } from "@/components/dashboard/CopyLinkButton";
import { ProposalActions } from "@/components/dashboard/ProposalActions";
import { SectionEngagement } from "@/components/dashboard/SectionEngagement";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { StatusTimeline } from "@/components/dashboard/StatusTimeline";
import { getProposalAnalytics } from "@/lib/analytics-queries";
import { prisma } from "@/lib/db";
import { parseProposalContent } from "@/lib/schema/proposal-content";
import { publicProposalUrl } from "@/lib/urls";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export default async function ProposalDetailPage({ params }: PageProps) {
  const { id } = await params;

  const proposal = await prisma.proposal.findUnique({
    where: { id },
    include: {
      client: true,
      signature: true,
      payments: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!proposal) notFound();

  const content = parseProposalContent(proposal.content);
  const analytics = await getProposalAnalytics(proposal.id, content.sections);
  const publicUrl = publicProposalUrl(proposal.slug);

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/dashboard"
          className="text-sm text-ink-faint transition-colors hover:text-ink"
        >
          ← All proposals
        </Link>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-[-0.01em] text-ink">
                {proposal.title}
              </h1>
              <StatusBadge status={proposal.status} />
            </div>
            <p className="mt-1.5 text-[0.95rem] text-ink-faint">
              {proposal.client
                ? [proposal.client.name, proposal.client.company].filter(Boolean).join(" · ")
                : "No client attached"}
            </p>
          </div>

          <ProposalActions
            proposalId={proposal.id}
            status={proposal.status}
            previewUrl={`/p/${proposal.slug}?preview=1`}
          />
        </div>
      </div>

      <section className="rounded-2xl border border-rule bg-surface p-6">
        <h2 className="font-semibold text-ink">Share with your client</h2>
        <p className="mt-1 text-sm text-ink-faint">
          Send this link however you like — no account needed to open it.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <input
            readOnly
            value={publicUrl}
            className="min-w-0 flex-1 rounded-lg border border-rule bg-tint px-3.5 py-2.5 text-sm text-ink-soft"
          />
          <CopyLinkButton
            url={publicUrl}
            className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
          />
        </div>
      </section>

      <StatusTimeline
        createdAt={proposal.createdAt}
        sentAt={proposal.sentAt}
        firstViewedAt={proposal.firstViewedAt}
        acceptedAt={proposal.acceptedAt}
        declinedAt={proposal.declinedAt}
      />

      <CommentsSummary proposalId={proposal.id} sections={content.sections} />

      {proposal.status === "ACCEPTED" ? <PaymentsPanel payments={proposal.payments} /> : null}

      <AnalyticsSummary analytics={analytics} />
      <SectionEngagement sections={analytics.sections} />

      {proposal.signature ? (
        <section className="rounded-2xl border border-rule bg-surface p-6">
          <h2 className="font-semibold text-ink">Signature</h2>
          <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            <Detail label="Signed by" value={proposal.signature.typedName} />
            <Detail label="Email" value={proposal.signature.typedEmail || "—"} />
            <Detail
              label="Signed at"
              value={proposal.signature.createdAt.toLocaleString("en-US")}
            />
            <Detail label="IP address" value={proposal.signature.ip} />
          </dl>

          <div className="mt-6 border-t border-rule pt-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={proposal.signature.signatureImage}
              alt={`Signature of ${proposal.signature.typedName}`}
              className="h-20 w-auto"
            />
          </div>

          <details className="mt-6 border-t border-rule pt-5">
            <summary className="cursor-pointer text-sm font-medium text-ink-soft">
              Audit record
            </summary>
            <div className="mt-4 space-y-3 text-sm text-ink-soft">
              <p>
                <span className="text-ink-faint">Consent agreed to: </span>
                {proposal.signature.consentText}
              </p>
              <p className="break-all">
                <span className="text-ink-faint">Document fingerprint (SHA-256): </span>
                <code className="text-xs">{proposal.signature.contentSnapshotHash}</code>
              </p>
              <p>
                <span className="text-ink-faint">User agent: </span>
                {proposal.signature.userAgent}
              </p>
            </div>
          </details>
        </section>
      ) : null}

      {proposal.declineReason ? (
        <section className="rounded-2xl border border-rule bg-surface p-6">
          <h2 className="font-semibold text-ink">Reason given for declining</h2>
          <p className="mt-2 text-ink-soft">{proposal.declineReason}</p>
        </section>
      ) : null}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-ink-faint">{label}</dt>
      <dd className="mt-0.5 text-[0.95rem] text-ink">{value}</dd>
    </div>
  );
}
