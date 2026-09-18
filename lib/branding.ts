import { prisma } from "./db";
import { DEFAULT_THEME, ThemeSchema, type Theme } from "./schema/theme";

const SINGLETON_ID = "default";

export async function getBranding() {
  return prisma.branding.upsert({
    where: { id: SINGLETON_ID },
    update: {},
    create: { id: SINGLETON_ID, accentColor: DEFAULT_THEME.accentColor },
  });
}

/** Branding, shaped as a proposal theme for newly created proposals. */
export async function themeFromBranding(): Promise<Theme> {
  const branding = await getBranding();
  return ThemeSchema.parse({
    accentColor: branding.accentColor,
    fontFamily: branding.fontFamily,
    logoUrl: branding.logoUrl ?? undefined,
    companyName: branding.companyName ?? undefined,
  });
}

/** Company background handed to the model as source material. */
export async function companyContext(): Promise<string | null> {
  const branding = await getBranding();
  const parts = [
    branding.companyName ? `Company name: ${branding.companyName}` : null,
    branding.websiteUrl ? `Website: ${branding.websiteUrl}` : null,
    branding.aboutCompany,
    branding.defaultTerms ? `Standard terms we use:\n${branding.defaultTerms}` : null,
  ].filter(Boolean);

  return parts.length ? parts.join("\n\n") : null;
}
