"use client";

import { createContext, useContext, useState } from "react";

type PricingSelection = {
  /** Pricing item ids currently included in the total. */
  selectedIds: string[];
  setSelectedIds: (ids: string[]) => void;
};

/**
 * The client's optional-item choices, shared between the pricing table (where
 * the toggles live) and the signature block (which submits them). Owning the
 * state here rather than inside the pricing table means there is exactly one
 * copy of the selection on the page, and signing can see it.
 *
 * Seeded server-side with the proposal's default selection, so a client who
 * signs without touching the pricing table still submits the correct set.
 */
const PricingSelectionContext = createContext<PricingSelection | null>(null);

export function PricingSelectionProvider({
  defaultSelectedIds,
  children,
}: {
  defaultSelectedIds: string[];
  children: React.ReactNode;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(defaultSelectedIds);

  return (
    <PricingSelectionContext.Provider value={{ selectedIds, setSelectedIds }}>
      {children}
    </PricingSelectionContext.Provider>
  );
}

export function usePricingSelection(): PricingSelection {
  const context = useContext(PricingSelectionContext);
  if (!context) {
    throw new Error("usePricingSelection must be used inside a PricingSelectionProvider");
  }
  return context;
}
