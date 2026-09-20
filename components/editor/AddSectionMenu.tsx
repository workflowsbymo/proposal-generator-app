"use client";

import { useEffect, useRef, useState } from "react";
import { SECTION_TYPE_LABELS, type SectionType } from "@/lib/schema/sections";

/** Grouped so the list reads like a document outline rather than a type dump. */
const GROUPS: { label: string; types: SectionType[] }[] = [
  { label: "Narrative", types: ["cover", "rich_text", "feature_grid"] },
  { label: "The work", types: ["scope_of_work", "deliverables", "timeline"] },
  { label: "Credibility", types: ["team", "case_studies", "testimonials"] },
  { label: "Commercials", types: ["pricing_table", "terms", "signature_block", "payment"] },
];

const DESCRIPTIONS: Record<SectionType, string> = {
  cover: "Title page with client and date",
  rich_text: "Heading plus prose — summaries, approach, next steps",
  feature_grid: "Two-column points, e.g. why choose us",
  scope_of_work: "Numbered workstreams with descriptions",
  deliverables: "Checklist of what the client receives",
  timeline: "Phases with durations",
  team: "The people on the project",
  case_studies: "Past work with challenge and result",
  testimonials: "Client quotes",
  pricing_table: "Line items with optional add-ons and totals",
  terms: "Long-form terms and conditions",
  signature_block: "Accept, sign, or decline",
  payment: "Payment schedule",
};

export function AddSectionMenu({
  onSelect,
  label,
}: {
  onSelect: (type: SectionType) => void;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative z-10">
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={() => setOpen((current) => !current)}
        className={`flex h-6 items-center gap-1.5 rounded-full border border-rule-strong bg-paper px-2.5 text-xs font-medium text-ink-faint transition-opacity hover:text-ink ${
          open ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        }`}
      >
        <span aria-hidden>+</span> Add section
      </button>

      {open ? (
        <div className="absolute left-1/2 top-8 w-[20rem] -translate-x-1/2 overflow-hidden rounded-xl border border-rule bg-paper shadow-[0_8px_30px_rgba(20,24,31,0.12)]">
          <div className="max-h-[22rem] overflow-y-auto py-1.5">
            {GROUPS.map((group) => (
              <div key={group.label} className="px-1.5 py-1">
                <p className="px-2.5 py-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                  {group.label}
                </p>
                {group.types.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      onSelect(type);
                      setOpen(false);
                    }}
                    className="block w-full rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-paper-sunk"
                  >
                    <span className="block text-sm font-medium text-ink">
                      {SECTION_TYPE_LABELS[type]}
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-ink-faint">
                      {DESCRIPTIONS[type]}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
