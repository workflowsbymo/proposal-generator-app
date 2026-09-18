import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { AnalyticsBeacon } from "@/components/proposal/AnalyticsBeacon";
import { ProposalToolbar } from "@/components/proposal/ProposalToolbar";
import { ThemeProvider } from "@/components/proposal/ThemeProvider";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { CommentsProvider } from "@/components/comments/CommentsProvider";
import { PricingSelectionProvider } from "@/components/proposal/PricingSelectionProvider";
import { loadThreads } from "@/lib/comments";
import { applyCheckoutSession } from "@/lib/payment-reconcile";
import { defaultSelection, ensurePayments } from "@/lib/payments";
import { parseProposalContent } from "@/lib/schema/proposal-content";
import { ThemeSchema } from "@/lib/schema/theme";
import { stripe, stripeConfigured } from "@/lib/stripe";
import type { PaymentNotice, PaymentView } from "@/components/sections/PaymentSection";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function loadProposal(slug: string) {
  return prisma.proposal.findUnique({
    where: { slug },
    include: { client: true, signature: true },
  });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const proposal = await loadProposal(slug);
  return {
    title: proposal ? proposal.title : "Proposal",
    robots: { index: false, follow: false },
  };
}

export default async function PublicProposalPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const query = await searchParams;

  const proposal = await loadProposal(slug);
  if (!proposal) notFound();

  // Preview must be gated on a real session — otherwise a client could suppress
  // their own view tracking just by adding the query parameter.
  const isPreview =
    query.preview === "1" &&
    (await verifySession((await cookies()).get(SESSION_COOKIE)?.value));

  const content = parseProposalContent(proposal.content);
  const theme = ThemeSchema.parse(proposal.theme);

  const isExpired = Boolean(proposal.expiresAt && proposal.expiresAt.getTime() < Date.now());
  const finalized =
    proposal.status === "ACCEPTED"
      ? ("accepted" as const)
      : proposal.status === "DECLINED"
        ? ("declined" as const)
        : null;

  // Returning from Stripe Checkout: settle this session before rendering, so a
  // client who lands back here sees "Paid" even if the webhook hasn't arrived.
  const sessionId = typeof query.session_id === "string" ? query.session_id : null;
  if (sessionId && stripeConfigured()) {
    try {
      const session = await stripe().checkout.sessions.retrieve(sessionId);
      await applyCheckoutSession(session);
    } catch {
      // The webhook remains the authoritative path if this lookup fails.
    }
  }

  const payments: PaymentView[] =
    finalized === "accepted"
      ? (
          await ensurePayments(
            proposal.id,
            proposal.currency,
            content,
            proposal.signature?.acceptedTotal ?? null
          )
        ).map((payment) => ({
          id: payment.id,
          scheduleId: payment.scheduleId,
          label: payment.label,
          amount: payment.amount,
          currency: payment.currency,
          status: payment.status,
          dueLabel: payment.dueLabel,
          paidAt: payment.paidAt?.toISOString() ?? null,
        }))
      : [];

  const paymentNotice: PaymentNotice =
    query.payment === "success" ? "success" : query.payment === "cancelled" ? "cancelled" : null;

  return (
    <ThemeProvider theme={theme}>
      {isPreview ? (
        <div className="no-print bg-ink px-6 py-2.5 text-center text-sm text-white">
          Preview — this view is not tracked and the client sees none of this bar.
        </div>
      ) : null}

      <ProposalToolbar companyName={theme.companyName ?? proposal.client?.company ?? undefined} />

      {isExpired && !finalized ? (
        <div className="border-b border-rule bg-tint px-6 py-4 text-center text-sm text-ink-soft">
          This proposal expired on{" "}
          {proposal.expiresAt!.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
          . Get in touch and we&apos;ll send an updated version.
        </div>
      ) : null}

      <main>
        {/* audience="client": internal comments are filtered out in the query,
            so nothing on this page can reveal that any exist. */}
        <CommentsProvider
          audience="client"
          endpoint={`/api/p/${proposal.slug}/comments`}
          initialThreads={await loadThreads(proposal.id, "client")}
        >
        {/* Seeded with the proposal's defaults so signing without touching the
            pricing table still captures the right selection. */}
        <PricingSelectionProvider
          defaultSelectedIds={
            proposal.signature?.selectedPricingItemIds.length
              ? proposal.signature.selectedPricingItemIds
              : defaultSelection(content)
          }
        >
          <SectionRenderer
          sections={content.sections}
          context={{
            slug: proposal.slug,
            currency: proposal.currency,
            theme,
            finalized,
            signingClosed: isExpired,
            existingSignature: proposal.signature
              ? {
                  typedName: proposal.signature.typedName,
                  createdAt: proposal.signature.createdAt.toISOString(),
                  signatureImage: proposal.signature.signatureImage,
                }
              : null,
            payments,
            paymentNotice,
          }}
          />
        </PricingSelectionProvider>
        </CommentsProvider>
      </main>

      <footer className="border-t border-rule bg-surface px-6 py-10 text-center">
        <p className="text-sm text-ink-faint">
          {theme.companyName ? `${theme.companyName} · ` : ""}
          {proposal.title}
        </p>
      </footer>

      {isPreview ? null : <AnalyticsBeacon slug={proposal.slug} />}
    </ThemeProvider>
  );
}
