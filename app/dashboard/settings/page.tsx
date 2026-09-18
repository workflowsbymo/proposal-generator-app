import { getBranding } from "@/lib/branding";
import { BrandingForm } from "./BrandingForm";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const branding = await getBranding();

  return (
    <div className="mx-auto max-w-[42rem]">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-[-0.01em] text-ink">Settings</h1>
        <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-faint">
          Your branding is applied to every new proposal, and the background you write here is used
          when your proposals are written.
        </p>
      </div>

      <BrandingForm
        branding={{
          companyName: branding.companyName ?? "",
          websiteUrl: branding.websiteUrl ?? "",
          senderName: branding.senderName ?? "",
          senderEmail: branding.senderEmail ?? "",
          logoUrl: branding.logoUrl ?? "",
          accentColor: branding.accentColor,
          fontFamily: branding.fontFamily,
          aboutCompany: branding.aboutCompany ?? "",
          defaultTerms: branding.defaultTerms ?? "",
        }}
      />
    </div>
  );
}
