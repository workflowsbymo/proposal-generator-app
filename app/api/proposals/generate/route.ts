import { NextResponse } from "next/server";
import { z } from "zod";
import { AI_UNAVAILABLE_MESSAGE, AiUnavailableError } from "@/lib/ai/client";
import { GenerationError, generateProposal } from "@/lib/ai/generate-proposal";
import { companyContext, themeFromBranding } from "@/lib/branding";
import { createProposal } from "@/lib/create-proposal";
import { CONTENT_SCHEMA_VERSION, formatZodError } from "@/lib/schema/proposal-content";
import { ProposalBriefSchema } from "@/lib/schema/generation";

// Generating a full proposal takes well past the default serverless limit.
export const maxDuration = 300;

export async function POST(request: Request) {
  const parsedBrief = ProposalBriefSchema.safeParse(await request.json().catch(() => null));
  if (!parsedBrief.success) {
    return NextResponse.json(
      { error: "invalid_brief", detail: formatZodError(parsedBrief.error) },
      { status: 400 }
    );
  }
  const brief = parsedBrief.data;

  try {
    const generated = await generateProposal(brief, await companyContext());

    const proposal = await createProposal(
      {
        title: generated.title || brief.projectTitle,
        client: {
          name: brief.clientName,
          company: brief.clientCompany,
          email: brief.clientEmail || undefined,
        },
        theme: await themeFromBranding(),
        currency: brief.currency,
        content: {
          schemaVersion: CONTENT_SCHEMA_VERSION,
          sections: generated.sections,
        },
      },
      "AI generated"
    );

    return NextResponse.json({ ok: true, proposalId: proposal.id, slug: proposal.slug });
  } catch (error) {
    // Provider-side failure: one fixed sentence, nothing about the provider.
    // The status, error code and request id are already in the server log.
    if (error instanceof AiUnavailableError) {
      return NextResponse.json(
        { error: "ai_unavailable", detail: AI_UNAVAILABLE_MESSAGE },
        { status: 503 }
      );
    }
    // Written by us and safe to show: refusals, truncation, bad shape.
    if (error instanceof GenerationError) {
      return NextResponse.json({ error: "generation_failed", detail: error.message }, { status: 502 });
    }
    if (error instanceof z.ZodError) {
      // The model returned something the canonical content schema rejects.
      return NextResponse.json(
        {
          error: "invalid_generated_content",
          detail: `The generated proposal didn't validate:\n${formatZodError(error)}`,
        },
        { status: 502 }
      );
    }
    throw error;
  }
}
