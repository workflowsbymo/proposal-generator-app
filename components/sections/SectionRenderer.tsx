import type { Section } from "@/lib/schema/sections";
import type { Theme } from "@/lib/schema/theme";
import { CaseStudiesSection } from "./CaseStudiesSection";
import { CoverSection } from "./CoverSection";
import { DeliverablesSection } from "./DeliverablesSection";
import { FeatureGridSection } from "./FeatureGridSection";
import { PaymentSection, type PaymentNotice, type PaymentView } from "./PaymentSection";
import { PricingTableSection } from "./PricingTableSection";
import { RichTextSection } from "./RichTextSection";
import { ScopeOfWorkSection } from "./ScopeOfWorkSection";
import { SignatureBlockSection, type SignatureRecord } from "./SignatureBlockSection";
import { TeamSection } from "./TeamSection";
import { TermsSection } from "./TermsSection";
import { TestimonialsSection } from "./TestimonialsSection";
import { TimelineSection } from "./TimelineSection";

export type RenderContext = {
  slug: string;
  currency: string;
  theme: Theme;
  finalized: "accepted" | "declined" | null;
  /** Expired proposals stay readable, but can no longer be signed. */
  signingClosed: boolean;
  existingSignature: SignatureRecord | null;
  payments: PaymentView[];
  paymentNotice: PaymentNotice;
};

export function SectionRenderer({
  sections,
  context,
}: {
  sections: Section[];
  context: RenderContext;
}) {
  return (
    <>
      {sections.map((section, index) => (
        <RenderSection key={section.id} section={section} index={index} context={context} />
      ))}
    </>
  );
}

function RenderSection({
  section,
  index,
  context,
}: {
  section: Section;
  index: number;
  context: RenderContext;
}) {
  switch (section.type) {
    case "cover":
      return <CoverSection section={section} theme={context.theme} />;
    case "rich_text":
      // Hairline rules separate consecutive narrative sections; alternating
      // background bands are reserved for the two decision points.
      return <RichTextSection section={section} />;
    case "feature_grid":
      return <FeatureGridSection section={section} />;
    case "scope_of_work":
      return <ScopeOfWorkSection section={section} />;
    case "deliverables":
      return <DeliverablesSection section={section} />;
    case "timeline":
      return <TimelineSection section={section} />;
    case "team":
      return <TeamSection section={section} />;
    case "case_studies":
      return <CaseStudiesSection section={section} />;
    case "testimonials":
      return <TestimonialsSection section={section} />;
    case "pricing_table":
      return (
        <PricingTableSection
          section={section}
          currency={context.currency}
          locked={context.finalized === "accepted"}
        />
      );
    case "terms":
      return <TermsSection section={section} />;
    case "signature_block":
      return (
        <SignatureBlockSection
          section={section}
          slug={context.slug}
          finalized={context.finalized}
          signingClosed={context.signingClosed}
          existingSignature={context.existingSignature}
        />
      );
    case "payment":
      return (
        <PaymentSection
          section={section}
          currency={context.currency}
          slug={context.slug}
          payments={context.payments}
          accepted={context.finalized === "accepted"}
          notice={context.paymentNotice}
        />
      );
  }
}
