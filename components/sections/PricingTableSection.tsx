"use client";

import { useMemo } from "react";
import { Markdown } from "@/components/proposal/Markdown";
import { usePricingSelection } from "@/components/proposal/PricingSelectionProvider";
import { computePricingTotals, formatMoney, lineTotal } from "@/lib/pricing";
import type { PricingTableSection as PricingTableSectionData } from "@/lib/schema/sections";
import { SectionHeading, SectionShell } from "./SectionShell";

export function PricingTableSection({
  section,
  currency,
  locked = false,
}: {
  section: PricingTableSectionData;
  currency: string;
  /** Once accepted, the selection is part of the agreement and can't be changed. */
  locked?: boolean;
}) {
  // Selection lives in the shared provider, seeded with the proposal's default
  // selection, so the signature block submits exactly what is shown here.
  const { selectedIds, setSelectedIds } = usePricingSelection();

  const shown = useMemo(
    () => computePricingTotals(section, selectedIds),
    [section, selectedIds]
  );

  const hasOptional = section.items.some((item) => item.optional);

  function toggle(itemId: string) {
    setSelectedIds(
      selectedIds.includes(itemId)
        ? selectedIds.filter((id) => id !== itemId)
        : [...selectedIds, itemId]
    );
  }

  return (
    <SectionShell id={section.id} type={section.type} width="wide">
      <SectionHeading>{section.heading}</SectionHeading>
      {section.intro ? <Markdown className="mb-10 max-w-[44rem]">{section.intro}</Markdown> : null}

      <div className="overflow-hidden rounded-xl border border-rule">
        <ul className="divide-y divide-rule">
          {section.items.map((item) => {
            const included = !item.optional || selectedIds.includes(item.id);
            const interactive = item.optional && !locked;

            return (
              <li
                key={item.id}
                className={`flex items-start gap-4 p-5 sm:gap-5 sm:p-6 ${
                  included ? "" : "bg-tint"
                }`}
              >
                {item.optional ? (
                  <input
                    type="checkbox"
                    checked={included}
                    disabled={locked}
                    onChange={() => toggle(item.id)}
                    aria-label={`Include ${item.name}`}
                    className="mt-1 h-[18px] w-[18px] shrink-0 cursor-pointer accent-[var(--color-accent)] disabled:cursor-default"
                  />
                ) : (
                  <span aria-hidden className="mt-2 h-[18px] w-[18px] shrink-0">
                    <svg viewBox="0 0 12 12" className="h-3 w-3 text-ink-faint" fill="none">
                      <path
                        d="M2.5 6.2l2.2 2.2 4.8-4.8"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <p
                      className={`font-medium leading-snug ${
                        included ? "text-ink" : "text-ink-faint"
                      }`}
                    >
                      {item.name}
                    </p>
                    {item.optional ? (
                      <span className="rounded-full border border-rule px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-[0.1em] text-ink-faint">
                        Optional
                      </span>
                    ) : null}
                  </div>
                  {item.description ? (
                    <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ink-soft">
                      {item.description}
                    </p>
                  ) : null}
                  {item.quantity !== 1 ? (
                    <p className="mt-2 text-sm tabular-nums text-ink-faint">
                      {item.quantity} {item.unitLabel ?? "×"} {formatMoney(item.unitPrice, currency)}
                    </p>
                  ) : null}
                </div>

                <p
                  className={`shrink-0 pt-0.5 text-right font-semibold tabular-nums ${
                    included ? "text-ink" : "text-ink-faint line-through"
                  }`}
                >
                  {formatMoney(lineTotal(item), currency)}
                </p>
              </li>
            );
          })}
        </ul>

        <div className="accent-wash border-t border-rule px-5 py-6 sm:px-6">
          <dl className="ml-auto max-w-[22rem] space-y-2.5 text-[0.95rem]">
            <TotalRow label="Subtotal" value={formatMoney(shown.subtotal, currency)} />
            {shown.discountAmount > 0 ? (
              <TotalRow
                label={section.discount?.label ?? "Discount"}
                value={`− ${formatMoney(shown.discountAmount, currency)}`}
              />
            ) : null}
            {shown.taxAmount > 0 ? (
              <TotalRow
                label={section.taxLabel ?? "Tax"}
                value={formatMoney(shown.taxAmount, currency)}
              />
            ) : null}
            <div className="flex items-baseline justify-between gap-6 border-t border-[color-mix(in_srgb,var(--color-accent)_25%,white)] pt-3">
              <dt className="font-semibold text-ink">Total</dt>
              <dd className="text-xl font-semibold tabular-nums accent-ink">
                {formatMoney(shown.total, currency)}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {hasOptional && !locked ? (
        <p className="mt-4 text-sm text-ink-faint no-print">
          Tick or untick optional items — the total updates as you go.
        </p>
      ) : null}
      {section.note ? (
        <p className="mt-5 text-sm leading-relaxed text-ink-soft">{section.note}</p>
      ) : null}
    </SectionShell>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="tabular-nums text-ink">{value}</dd>
    </div>
  );
}
