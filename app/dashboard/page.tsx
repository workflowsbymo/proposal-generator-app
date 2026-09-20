import Link from "next/link";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { CopyLinkButton } from "@/components/dashboard/CopyLinkButton";
import { PaymentSummaryBadge } from "@/components/dashboard/PaymentsPanel";
import { prisma } from "@/lib/db";
import { summarizePayments } from "@/lib/payments";
import { publicProposalUrl } from "@/lib/urls";

export const metadata = { title: "Proposals" };
// Authenticated, always-live data — never prerendered at build time.
export const dynamic = "force-dynamic";

function formatDate(date: Date | null): string {
  if (!date) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default async function ProposalsPage() {
  const proposals = await prisma.proposal.findMany({
    orderBy: { updatedAt: "desc" },
    include: { client: true, payments: { select: { amount: true, status: true, currency: true } } },
  });

  if (!proposals.length) {
    return (
      <div className="rounded-2xl border border-rule bg-paper px-8 py-16 text-center">
        <h1 className="text-lg font-semibold text-ink">No proposals yet</h1>
        <p className="mx-auto mt-2 max-w-[28rem] text-[0.95rem] leading-relaxed text-ink-faint">
          Start with the client and project details — a full draft proposal gets written for you,
          ready to edit and send.
        </p>
        <Link
          href="/dashboard/proposals/new"
          className="mt-7 inline-block rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          Create your first proposal
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-7 flex items-end justify-between gap-6">
        <div>
          <h1 className="text-[length:var(--text-h2)] text-ink">Proposals</h1>
          <p className="mt-1.5 text-[0.95rem] text-ink-faint">
            {proposals.length} {proposals.length === 1 ? "proposal" : "proposals"}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-rule bg-paper">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-rule text-[length:var(--text-meta)] text-ink-faint">
              <th className="px-6 py-3.5 font-medium">Proposal</th>
              <th className="hidden px-6 py-3.5 font-medium sm:table-cell">Status</th>
              <th className="hidden px-6 py-3.5 font-medium md:table-cell">Payment</th>
              <th className="hidden whitespace-nowrap px-6 py-3.5 font-medium lg:table-cell">Last viewed</th>
              <th className="px-6 py-3.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {proposals.map((proposal) => (
              <tr key={proposal.id} className="group transition-colors hover:bg-paper-sunk">
                <td className="px-6 py-4">
                  <Link href={`/dashboard/proposals/${proposal.id}`} className="block">
                    <span className="font-medium text-ink">{proposal.title}</span>
                    <span className="mt-0.5 block text-sm text-ink-faint">
                      {proposal.client?.company ?? proposal.client?.name ?? "No client"}
                    </span>
                  </Link>
                </td>
                <td className="hidden px-6 py-4 sm:table-cell">
                  <StatusBadge status={proposal.status} />
                </td>
                <td className="hidden px-6 py-4 md:table-cell">
                  {proposal.status === "ACCEPTED" && proposal.payments.length ? (
                    <PaymentSummaryBadge label={summarizePayments(proposal.payments).label} />
                  ) : (
                    <span className="text-sm text-ink-faint">—</span>
                  )}
                </td>
                <td className="hidden whitespace-nowrap px-6 py-4 text-sm text-ink-soft lg:table-cell">
                  {formatDate(proposal.lastViewedAt)}
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-4 whitespace-nowrap">
                    <CopyLinkButton url={publicProposalUrl(proposal.slug)} />
                    <Link
                      href={`/dashboard/proposals/${proposal.id}`}
                      className="text-sm font-medium text-ink-faint transition-colors hover:text-ink"
                    >
                      Open
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
