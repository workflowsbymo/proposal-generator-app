import { NextResponse } from "next/server";
import { z } from "zod";
import { getBranding } from "@/lib/branding";
import { loadThreads } from "@/lib/comments";
import { prisma } from "@/lib/db";

const PatchSchema = z.object({
  resolved: z.boolean(),
});

/** Resolve or reopen a thread. Owner-only — there is no public equivalent. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  const { id, commentId } = await params;

  const parsed = PatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const comment = await prisma.comment.findFirst({
    where: { id: commentId, proposalId: id },
    select: { id: true },
  });
  if (!comment) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const branding = await getBranding();

  // Resolution is tracked on the thread root; replies stay readable either way.
  await prisma.comment.update({
    where: { id: commentId },
    data: parsed.data.resolved
      ? {
          resolvedAt: new Date(),
          resolvedBy: branding.senderName ?? branding.companyName ?? "You",
        }
      : { resolvedAt: null, resolvedBy: null },
  });

  return NextResponse.json({ ok: true, threads: await loadThreads(id, "owner") });
}
