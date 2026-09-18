import type { Payment } from "@prisma/client";
import { formatMoney } from "@/lib/pricing";
import { PAYMENT_STATUS_LABELS, summarizePayments } from "@/lib/payments";

export function PaymentsPanel({ payments }: { payments: Payment[] }) {
  if (!payments.length) {
    return (
      <section className="rounded-2xl border border-rule bg-surface p-6">
        <h2 className="font-semibold text-ink">Payments</h2>
        <p className="mt-2 text-sm text-ink-faint">
          No payment schedule on this proposal. Add a Payment section in the editor to collect
          money against it.
        </p>
      </section>
    );
  }

  const summary = summarizePayments(payments);

  return (
    <section className="rounded-2xl border border-rule bg-surface p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold text-ink">Payments</h2>
          <p className="mt-1 text-sm text-ink-faint">
            {formatMoney(summary.paid, summary.currency)} of{" "}
            {formatMoney(summary.total, summary.currency)} collected
          </p>
        </div>
        <PaymentSummaryBadge label={summary.label} />
      </div>

      <ul className="mt-5 divide-y divide-rule border-t border-rule">
        {payments.map((payment) => (
          <li key={payment.id} className="flex items-start justify-between gap-6 py-3.5">
            <div className="min-w-0">
              <p className="truncate text-[0.95rem] text-ink">{payment.label}</p>
              <p className="mt-0.5 text-sm text-ink-faint">
                {payment.status === "PAID" && payment.paidAt
                  ? `Paid ${payment.paidAt.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}`
                  : (payment.dueLabel ?? PAYMENT_STATUS_LABELS[payment.status])}
              </p>
              {payment.providerPaymentId ? (
                <p className="mt-1 truncate font-mono text-xs text-ink-faint">
                  {payment.providerPaymentId}
                </p>
              ) : null}
            </div>
            <div className="shrink-0 text-right">
              <p className="font-semibold tabular-nums text-ink">
                {formatMoney(payment.amount, payment.currency)}
              </p>
              <p
                className={`mt-0.5 text-sm ${
                  payment.status === "PAID"
                    ? "text-[#15803d]"
                    : payment.status === "FAILED"
                      ? "text-[#b91c1c]"
                      : "text-ink-faint"
                }`}
              >
                {PAYMENT_STATUS_LABELS[payment.status]}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PaymentSummaryBadge({ label }: { label: string }) {
  const className =
    label === "Fully paid"
      ? "bg-[#f0fdf4] text-[#15803d]"
      : label === "Partially paid"
        ? "bg-[#fffbeb] text-[#92400e]"
        : label === "Awaiting payment"
          ? "bg-ink/[0.06] text-ink-soft"
          : "bg-ink/[0.04] text-ink-faint";

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${className}`}>
      {label}
    </span>
  );
}
