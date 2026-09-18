"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { FONT_FAMILIES } from "@/lib/schema/theme";

const BrandingFormSchema = z.object({
  companyName: z.string().trim().max(200),
  websiteUrl: z.string().trim().max(300),
  senderName: z.string().trim().max(200),
  senderEmail: z.string().trim().max(200),
  logoUrl: z.string().trim().max(1000),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a valid colour"),
  fontFamily: z.enum(FONT_FAMILIES),
  aboutCompany: z.string().trim().max(4000),
  defaultTerms: z.string().trim().max(8000),
});

export type BrandingFormState = { ok: boolean; error?: string } | null;

export async function saveBranding(
  _previous: BrandingFormState,
  formData: FormData
): Promise<BrandingFormState> {
  const parsed = BrandingFormSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }

  const data = parsed.data;
  // Empty strings mean "not set" rather than a stored blank.
  const blankToNull = (value: string) => (value.length ? value : null);

  await prisma.branding.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      companyName: blankToNull(data.companyName),
      websiteUrl: blankToNull(data.websiteUrl),
      senderName: blankToNull(data.senderName),
      senderEmail: blankToNull(data.senderEmail),
      logoUrl: blankToNull(data.logoUrl),
      accentColor: data.accentColor,
      fontFamily: data.fontFamily,
      aboutCompany: blankToNull(data.aboutCompany),
      defaultTerms: blankToNull(data.defaultTerms),
    },
    update: {
      companyName: blankToNull(data.companyName),
      websiteUrl: blankToNull(data.websiteUrl),
      senderName: blankToNull(data.senderName),
      senderEmail: blankToNull(data.senderEmail),
      logoUrl: blankToNull(data.logoUrl),
      accentColor: data.accentColor,
      fontFamily: data.fontFamily,
      aboutCompany: blankToNull(data.aboutCompany),
      defaultTerms: blankToNull(data.defaultTerms),
    },
  });

  revalidatePath("/dashboard/settings");
  return { ok: true };
}
