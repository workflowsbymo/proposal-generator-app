import { after } from "next/server";
import type Stripe from "stripe";
import { prisma } from "./db";
import { notifyPaymentPaid } from "./notifications";

/**
 * Applies a Checkout Session's outcome to the payment ledger.
 *
 * Called from two places — the Stripe webhook and the client's return trip from
 * Checkout — so it must be idempotent: a payment already marked PAID is left
 * alone, and the same event arriving twice changes nothing.
 */
export async function applyCheckoutSession(session: Stripe.Checkout.Session): Promise<void> {
  const paymentId = session.metadata?.paymentId ?? session.client_reference_id;
  if (!paymentId) return;

  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.status === "PAID") return;

  const paid = session.payment_status === "paid";
  if (!paid) return;

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: "PAID",
      paidAt: new Date(),
      provider: "stripe",
      providerRef: session.id,
      providerPaymentId: paymentIntentId,
    },
  });

  // Only reachable once per payment: the `status === "PAID"` guard above returns
  // early on a replayed webhook, so Stripe's legitimate retries — and the
  // client's return trip hitting this at the same time — send one email each,
  // not one per delivery.
  const [proposal, siblings] = await Promise.all([
    prisma.proposal.findUnique({
      where: { id: payment.proposalId },
      select: {
        id: true,
        title: true,
        client: { select: { name: true, company: true } },
      },
    }),
    prisma.payment.findMany({
      where: { proposalId: payment.proposalId },
      select: { amount: true, status: true },
    }),
  ]);

  if (!proposal) return;

  const scheduleTotal = siblings.reduce((sum, row) => sum + row.amount, 0);
  const paidToDate = siblings
    .filter((row) => row.status === "PAID")
    .reduce((sum, row) => sum + row.amount, 0);
  const remainingLines = siblings.filter((row) => row.status !== "PAID").length;

  after(() =>
    notifyPaymentPaid(
      {
        id: proposal.id,
        title: proposal.title,
        clientLabel: proposal.client?.company ?? proposal.client?.name ?? null,
      },
      {
        label: payment.label,
        amount: payment.amount,
        currency: payment.currency,
        paidToDate,
        scheduleTotal,
        remainingLines,
      }
    )
  );
}

/** An abandoned or expired session leaves the line due again, not broken. */
export async function markSessionUnpaid(
  session: Stripe.Checkout.Session,
  status: "PENDING" | "FAILED"
): Promise<void> {
  const paymentId = session.metadata?.paymentId ?? session.client_reference_id;
  if (!paymentId) return;

  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.status === "PAID") return;

  await prisma.payment.update({
    where: { id: payment.id },
    data: { status },
  });
}

export async function markPaymentIntentFailed(intent: Stripe.PaymentIntent): Promise<void> {
  const payment = await prisma.payment.findFirst({
    where: { providerPaymentId: intent.id },
  });
  if (!payment || payment.status === "PAID") return;

  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: "FAILED" },
  });
}
