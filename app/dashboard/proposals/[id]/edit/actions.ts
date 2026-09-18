"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  CONTENT_SCHEMA_VERSION,
  ProposalContentSchema,
  formatZodError,
} from "@/lib/schema/proposal-content";

export type SaveResult = { ok: true } | { ok: false; error: string };

/**
 * Writes the section list back to the proposal in place. Edits update the
 * current version rather than appending a ProposalVersion — snapshots belong to
 * the version-history phase, not to every reorder.
 *
 * Runs under /dashboard, which the proxy already gates on the admin session.
 */
export async function saveSections(
  proposalId: string,
  sections: unknown
): Promise<SaveResult> {
  const parsed = ProposalContentSchema.safeParse({
    schemaVersion: CONTENT_SCHEMA_VERSION,
    sections,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: `That change didn't validate:\n${formatZodError(parsed.error as z.ZodError)}`,
    };
  }

  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    select: { id: true, slug: true },
  });
  if (!proposal) {
    return { ok: false, error: "This proposal no longer exists." };
  }

  await prisma.proposal.update({
    where: { id: proposalId },
    data: { content: parsed.data },
  });

  revalidatePath(`/dashboard/proposals/${proposalId}`);
  revalidatePath(`/dashboard/proposals/${proposalId}/edit`);
  // The client-facing page reflects edits immediately, even after signing.
  revalidatePath(`/p/${proposal.slug}`);

  return { ok: true };
}
