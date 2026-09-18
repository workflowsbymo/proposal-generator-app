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
  tone?: "default" | "tint";
  width?: "text" | "wide" | "full";
  className?: string;
  children: React.ReactNode;
}) {
  const inner =
    width === "full"
      ? ""
      : width === "wide"
        ? "mx-auto w-full max-w-[54rem] px-6"
        : "mx-auto w-full max-w-[44rem] px-6";

  return (
    <section
      // Read by the analytics observer to attribute time to a section.
      data-section-id={id}
      data-section-type={type}
      className={`proposal-section print-block ${
        tone === "tint" ? "bg-tint" : "bg-surface"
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

export function SectionHeading({
  eyebrow,
  children,
}: {
  eyebrow?: string;
  children: React.ReactNode;
}) {
  return (
    <header className="mb-8">
      {eyebrow ? (
        <p className="mb-3 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-accent">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="text-[1.75rem] font-semibold leading-tight tracking-[-0.01em] text-ink sm:text-[2.125rem]">
        {children}
      </h2>
    </header>
  );
}
