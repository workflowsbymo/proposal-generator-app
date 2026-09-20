import { SectionComments } from "@/components/comments/SectionComments";
import type { Section } from "@/lib/schema/sections";

export function SectionShell({
  id,
  type,
  tone = "default",
  width = "text",
  className,
  children,
}: {
  id: string;
  type: Section["type"];
  /** "sunk" marks a decision point — pricing, signature — not decoration. */
  tone?: "default" | "sunk";
  width?: "text" | "wide" | "full";
  className?: string;
  children: React.ReactNode;
}) {
  // One container width for every section, so the document keeps a single left
  // margin from cover to signature. Reading measure is held by the paragraph
  // itself (.prose-proposal caps at 68ch), not by narrowing the container —
  // narrowing it would shift the left edge and break the alignment.
  const inner = width === "full" ? "" : "mx-auto w-full max-w-[52rem] px-7 sm:px-10";

  return (
    <section
      // Read by the analytics observer to attribute time to a section.
      data-section-id={id}
      data-section-type={type}
      className={`proposal-section print-block border-t border-rule ${
        tone === "sunk" ? "bg-paper-sunk" : "bg-paper"
      } py-16 sm:py-24 ${className ?? ""}`}
    >
      <div className={inner}>
        {children}
        {/* Renders nothing unless a CommentsProvider is above it. */}
        <SectionComments sectionId={id} />
      </div>
    </section>
  );
}

export function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-7 text-[length:var(--text-h2)] leading-[1.15] text-ink">{children}</h2>
  );
}

/** A quieter heading for subordinate blocks inside a section. */
export function SectionSubheading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[length:var(--text-h3)] leading-[1.2] text-ink">{children}</h3>
  );
}
