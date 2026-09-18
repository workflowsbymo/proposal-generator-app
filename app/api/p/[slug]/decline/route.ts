import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const DeclineRequestSchema = z.object({
  reason: z.string().trim().max(2000).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const parsed = DeclineRequestSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const proposal = await prisma.proposal.findUnique({
    where: { slug },
    select: { id: true, status: true },
  });
  if (!proposal) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  if (proposal.status === "ACCEPTED" || proposal.status === "DECLINED") {
    return NextResponse.json({ error: "already_finalized" }, { status: 409 });
  }

  const declinedAt = new Date();
  await prisma.proposal.update({
    where: { id: proposal.id },
    data: {
      status: "DECLINED",
      declinedAt,
      declineReason: parsed.data.reason,
    },
  });

  return NextResponse.json({ ok: true, declinedAt: declinedAt.toISOString() });
}
