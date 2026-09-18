"use client";

import { useState } from "react";
import { Markdown } from "@/components/proposal/Markdown";
import { formatMoney } from "@/lib/pricing";
import type { PaymentSection as PaymentSectionData } from "@/lib/schema/sections";
import { SectionHeading, SectionShell } from "./SectionShell";

/** Serializable view of a Payment row, as passed from the server component. */
export type PaymentView = {
  id: string;
  scheduleId: string;
  label: string;
  amount: number;
  currency: string;
  status: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
  dueLabel: string | null;
  paidAt: string | null;
};

export type PaymentNotice = "success" | "cancelled" | null;

export function PaymentSection({
  section,
  currency,
  slug,
  payments,
  accepted,
  notice,
}: {
  section: PaymentSectionData;
  currency: string;
  slug: string;
  payments: PaymentView[];
  /** Payment opens only once the proposal is signed. */
  accepted: boolean;
  notice: PaymentNotice;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const byScheduleId = new Map(payments.map((payment) => [payment.scheduleId, payment]));

  async function pay(paymentId: string) {
    setBusyId(paymentId);
    setError(null);
    try {
      const response = await fetch(`/api/p/${slug}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId }),
      });
      const data = (await response.json().catch(() => null)) as
        | { url?: string; detail?: string }
        | null;

      if (!response.ok || !data?.url) {
        setError(data?.detail ?? `Couldn't start checkout (error ${response.status}).`);
        setBusyId(null);
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Couldn't reach the server. Please check your connection and try again.");
      setBusyId(null);
    }
  }

  const allPaid =
    payments.length > 0 && payments.every((payment) => payment.status === "PAID");

  return (
    <SectionShell id={section.id} type={section.type} tone="tint">
      <SectionHeading>{section.heading}</SectionHeading>
      {section.intro ? <Markdown className="mb-8">{section.intro}</Markdown> : null}

      {notice === "cancelled" ? (
        <p className="mb-6 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-sm text-[#92400e]">
          Payment not completed — nothing was charged. You can try again whenever you&apos;re
          ready.
        </p>
      ) : null}
      {notice === "success" ? (
        <p className="mb-6 rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-sm text-[#15803d]">
          Payment received — thank you. A receipt is on its way from Stripe.
        </p>
      ) : null}
      {allPaid ? (
        <p className="mb-6 rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-sm font-medium text-[#15803d]">
          This proposal is fully paid.
        </p>
      ) : null}

      <ol className="divide-y divide-rule overflow-hidden rounded-xl border border-rule bg-surface">
        {section.schedule.map((entry, index) => {
          const payment = byScheduleId.get(entry.id);
          const amount = payment
            ? formatMoney(payment.amount, payment.currency)
            : entry.amount !== undefined
              ? formatMoney(entry.amount, currency)
              : entry.percentOfTotal !== undefined
                ? `${entry.percentOfTotal}%`
                : "—";

          return (
            <li key={entry.id} id={entry.id} className="p-6">
              <div className="flex items-start justify-between gap-6">
                <div className="flex min-w-0 gap-5">
                  <span className="accent-wash-strong accent-ink flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium leading-snug text-ink">{entry.label}</p>
                    {entry.description ? (
                      <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ink-soft">
                        {entry.description}
                      </p>
                    ) : null}
                    {entry.dueLabel ? (
                      <p className="mt-2 text-xs uppercase tracking-[0.12em] text-ink-faint">
                        {entry.dueLabel}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="font-semibold tabular-nums text-ink">{amount}</p>
                  {payment ? <StatusPill status={payment.status} /> : null}
                </div>
              </div>

              {accepted && payment && payment.status !== "PAID" ? (
                <div className="mt-4 flex justify-end no-print">
                  <button
                    type="button"
                    onClick={() => pay(payment.id)}
                    disabled={busyId !== null}
                    className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                  >
                    {busyId === payment.id
                      ? "Opening checkout…"
                      : payment.status === "FAILED"
                        ? "Try payment again"
                        : `Pay ${amount}`}
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      {error ? (
        <p className="mt-5 rounded-lg bg-[#fef2f2] px-4 py-3 text-sm text-[#b91c1c]">{error}</p>
      ) : null}

      {!accepted ? (
        <p className="mt-5 text-sm text-ink-faint">
          Payment opens once the proposal is signed.
        </p>
      ) : null}

      {section.methodsNote ? (
        <p className="mt-5 text-sm leading-relaxed text-ink-faint">{section.methodsNote}</p>
      ) : null}
    </SectionShell>
  );
}

function StatusPill({ status }: { status: PaymentView["status"] }) {
  const styles: Record<PaymentView["status"], { label: string; className: string }> = {
    PENDING: { label: "Due", className: "bg-ink/[0.06] text-ink-soft" },
    PAID: { label: "Paid", className: "bg-[#f0fdf4] text-[#15803d]" },
    FAILED: { label: "Payment failed", className: "bg-[#fef2f2] text-[#b91c1c]" },
    REFUNDED: { label: "Refunded", className: "bg-[#f5f3ff] text-[#6d28d9]" },
  };
  const style = styles[status];

  return (
    <span
      className={`mt-1.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${style.className}`}
    >
      {style.label}
    </span>
  );
}
