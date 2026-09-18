"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { generateSlug } from "@/lib/slug";

// These run under /dashboard, which middleware already gates on the admin
// session, so each action inherits that protection.

export async function markAsSent(proposalId: string) {
  await prisma.proposal.update({
    where: { id: proposalId },
    data: { status: "SENT", sentAt: new Date() },
  });
  revalidatePath(`/dashboard/proposals/${proposalId}`);
  revalidatePath("/dashboard");
}

export async function markAsAccepted(proposalId: string) {
  await prisma.proposal.update({
    where: { id: proposalId },
    data: { status: "ACCEPTED", acceptedAt: new Date() },
  });
  revalidatePath(`/dashboard/proposals/${proposalId}`);
  revalidatePath("/dashboard");
}

export async function reopenProposal(proposalId: string) {
  await prisma.proposal.update({
    where: { id: proposalId },
    data: {
      status: "SENT",
      acceptedAt: null,
      declinedAt: null,
      declineReason: null,
    },
  });
  revalidatePath(`/dashboard/proposals/${proposalId}`);
  revalidatePath("/dashboard");
}

export async function duplicateProposal(proposalId: string) {
  const source = await prisma.proposal.findUniqueOrThrow({ where: { id: proposalId } });

  const copy = await prisma.proposal.create({
    data: {
      title: `${source.title} (copy)`,
      slug: generateSlug(source.title),
      clientId: source.clientId,
      content: source.content as object,
      theme: source.theme as object,
      currency: source.currency,
      status: "DRAFT",
    },
  });

  revalidatePath("/dashboard");
  redirect(`/dashboard/proposals/${copy.id}`);
}

export async function deleteProposal(proposalId: string) {
  await prisma.proposal.delete({ where: { id: proposalId } });
  revalidatePath("/dashboard");
  redirect("/dashboard");
}
