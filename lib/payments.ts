import type { Payment, PaymentStatus } from "@prisma/client";
import { prisma } from "./db";
import { computePricingTotals, defaultSelectedItemIds } from "./pricing";
import type { ProposalContent } from "./schema/proposal-content";
import type { PaymentSection } from "./schema/sections";

export type ScheduleLine = {
  scheduleId: string;
  label: string;
  description?: string;
  dueLabel?: string;
  /** Integer minor units. */
  amount: number;
};

export function pricingSection(content: ProposalContent) {
  const section = content.sections.find((entry) => entry.type === "pricing_table");
  return section && section.type === "pricing_table" ? section : null;
}

/**
 * The single place a pricing total is computed. Every stage — rendering,
 * signing, payment materialisation — goes through this, so the figure can't
 * drift between them.
 */
export function pricingTotalFor(
  content: ProposalContent,
  selectedItemIds: string[]
): number {
  const pricing = pricingSection(content);
  if (!pricing) return 0;
  return computePricingTotals(pricing, selectedItemIds).total;
}

/** The selection a proposal starts with, before the client touches anything. */
export function defaultSelection(content: ProposalContent): string[] {
  const pricing = pricingSection(content);
  return pricing ? defaultSelectedItemIds(pricing) : [];
}

/** Used only as a fallback for signatures taken before the total was captured. */
export function defaultPricingTotal(content: ProposalContent): number {
  return pricingTotalFor(content, defaultSelection(content));
}

export function paymentSection(content: ProposalContent): PaymentSection | null {
  const section = content.sections.find((entry) => entry.type === "payment");
  return section && section.type === "payment" ? section : null;
}

/**
 * Turns the proposal's payment schedule into concrete billable lines.
 * A line with a fixed `amount` is used as-is; `percentOfTotal` is resolved
 * against `acceptedTotal` — which the caller must supply, so this function
 * never quietly falls back to a different total than the one agreed.
 */
export function resolveSchedule(
  content: ProposalContent,
  acceptedTotal: number
): ScheduleLine[] {
  const section = paymentSection(content);
  if (!section) return [];

  const total = acceptedTotal;

  return section.schedule
    .map((entry) => {
      const amount =
        entry.amount !== undefined
          ? entry.amount
          : entry.percentOfTotal !== undefined
            ? Math.round((total * entry.percentOfTotal) / 100)
            : 0;

      return {
        scheduleId: entry.id,
        label: entry.label || "Payment",
        description: entry.description,
        dueLabel: entry.dueLabel,
        amount,
      };
    })
    .filter((line) => line.amount > 0);
}

/**
 * Creates the payment ledger for an accepted proposal, once. Idempotent: the
 * unique [proposalId, scheduleId] constraint means a concurrent call can't
 * double-create, and lines already present are left untouched.
 */
export async function ensurePayments(
  proposalId: string,
  currency: string,
  content: ProposalContent,
  /**
   * The total captured at signature time. Null for proposals signed before it
   * was recorded, or accepted manually from the dashboard with no signature —
   * those fall back to the default selection, logged so it's visible.
   */
  capturedAcceptedTotal: number | null
): Promise<Payment[]> {
  let total = capturedAcceptedTotal;

  if (total === null) {
    total = defaultPricingTotal(content);
    const usesPercentages = paymentSection(content)?.schedule.some(
      (entry) => entry.percentOfTotal !== undefined
    );
    if (usesPercentages) {
      console.warn(
        `[payments] Proposal ${proposalId} has percentage-based payment lines but no accepted ` +
          `total captured at signing. Billing against the default selection ` +
          `(${total}). Signed before accepted-total capture, or accepted without a signature.`
      );
    }
  }

  const lines = resolveSchedule(content, total);

  if (lines.length) {
    await prisma.payment.createMany({
      data: lines.map((line) => ({
        proposalId,
        scheduleId: line.scheduleId,
        label: line.label,
        dueLabel: line.dueLabel,
        amount: line.amount,
        currency,
      })),
      skipDuplicates: true,
    });
  }

  return prisma.payment.findMany({
    where: { proposalId },
    orderBy: { createdAt: "asc" },
  });
}

export type PaymentSummary = {
  label: "Fully paid" | "Partially paid" | "Awaiting payment" | "No payment schedule";
  paid: number;
  due: number;
  total: number;
  currency: string;
};

/** Takes only the fields it needs, so list views don't have to over-fetch. */
export function summarizePayments(
  payments: { amount: number; status: PaymentStatus; currency: string }[]
): PaymentSummary {
  if (!payments.length) {
    return { label: "No payment schedule", paid: 0, due: 0, total: 0, currency: "USD" };
  }

  const total = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const paid = payments
    .filter((payment) => payment.status === "PAID")
    .reduce((sum, payment) => sum + payment.amount, 0);

  const label: PaymentSummary["label"] =
    paid >= total && total > 0 ? "Fully paid" : paid > 0 ? "Partially paid" : "Awaiting payment";

  return { label, paid, due: total - paid, total, currency: payments[0]!.currency };
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Due",
  PAID: "Paid",
  FAILED: "Payment failed",
  REFUNDED: "Refunded",
};
