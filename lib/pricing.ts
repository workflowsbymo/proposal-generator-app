import type { PricingItem, PricingTableSection } from "./schema/sections";

export type PricingTotals = {
  /** All values are integer minor units (cents). */
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
};

export function lineTotal(item: PricingItem): number {
  return Math.round(item.unitPrice * item.quantity);
}

export function defaultSelectedItemIds(section: PricingTableSection): string[] {
  return section.items
    .filter((item) => !item.optional || item.defaultSelected)
    .map((item) => item.id);
}

export function computePricingTotals(
  section: PricingTableSection,
  selectedItemIds: string[]
): PricingTotals {
  const selected = new Set(selectedItemIds);

  const subtotal = section.items.reduce((sum, item) => {
    // Non-optional items always count, regardless of selection state.
    const included = !item.optional || selected.has(item.id);
    return included ? sum + lineTotal(item) : sum;
  }, 0);

  const discountAmount = section.discount
    ? section.discount.kind === "percent"
      ? Math.round((subtotal * section.discount.value) / 100)
      : Math.min(section.discount.value, subtotal)
    : 0;

  const afterDiscount = subtotal - discountAmount;

  const taxAmount = section.taxRatePercent
    ? Math.round((afterDiscount * section.taxRatePercent) / 100)
    : 0;

  return {
    subtotal,
    discountAmount,
    taxAmount,
    total: afterDiscount + taxAmount,
  };
}

export function formatMoney(minorUnits: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(minorUnits / 100);
}
