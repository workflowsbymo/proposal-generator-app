import { NextResponse } from "next/server";
import { z } from "zod";
import { AI_UNAVAILABLE_MESSAGE, AiUnavailableError, GenerationError } from "@/lib/ai/client";
import { rewriteSection } from "@/lib/ai/rewrite-section";
import { prisma } from "@/lib/db";
import { formatZodError, parseProposalContent } from "@/lib/schema/proposal-content";

export const maxDuration = 300;

const RequestSchema = z.object({
  sectionId: z.string().min(1),
  instruction: z.string().trim().min(3).max(2000),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const parsed = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_request", detail: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const proposal = await prisma.proposal.findUnique({
    where: { id },
    include: { client: true },
  });
  if (!proposal) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const content = parseProposalContent(proposal.content);
  const section = content.sections.find((entry) => entry.id === parsed.data.sectionId);
  if (!section) {
    return NextResponse.json({ error: "section_not_found" }, { status: 404 });
  }

  try {
    // Returned for review only — nothing is written until the user accepts it.
    const rewritten = await rewriteSection({
      section,
      instruction: parsed.data.instruction,
      proposalTitle: proposal.title,
      clientLabel:
        proposal.client?.company ?? proposal.client?.name ?? null,
      currency: proposal.currency,
    });

    return NextResponse.json({ ok: true, section: rewritten });
  } catch (error) {
    if (error instanceof AiUnavailableError) {
      return NextResponse.json(
        { error: "ai_unavailable", detail: AI_UNAVAILABLE_MESSAGE },
        { status: 503 }
      );
    }
    if (error instanceof GenerationError) {
      return NextResponse.json(
        { error: "rewrite_failed", detail: error.message },
        { status: 502 }
      );
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "invalid_rewrite",
          detail: `The rewritten section didn't validate:\n${formatZodError(error)}`,
        },
        { status: 502 }
      );
    }
    throw error;
  }
}
