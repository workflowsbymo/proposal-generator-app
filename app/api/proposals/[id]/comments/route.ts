import { NextResponse } from "next/server";
import { z } from "zod";
import { getBranding } from "@/lib/branding";
import { loadThreads } from "@/lib/comments";
import { prisma } from "@/lib/db";
import { parseProposalContent } from "@/lib/schema/proposal-content";

const PostCommentSchema = z.object({
  sectionId: z.string().min(1).max(200),
  body: z.string().trim().min(1).max(5000),
  // Required with no default: whoever posts has to choose each time, so an
  // internal note can't slip out through a forgotten default.
  visibility: z.enum(["INTERNAL", "CLIENT"]),
  parentId: z.string().min(1).optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const proposal = await prisma.proposal.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!proposal) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  return NextResponse.json({ threads: await loadThreads(proposal.id, "owner") });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const parsed = PostCommentSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "invalid_payload",
        detail: "Write a comment and choose whether it's internal or visible to the client.",
      },
      { status: 400 }
    );
  }

  const proposal = await prisma.proposal.findUnique({
    where: { id },
    select: { id: true, content: true },
  });
  if (!proposal) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const content = parseProposalContent(proposal.content);
  if (!content.sections.some((section) => section.id === parsed.data.sectionId)) {
    return NextResponse.json({ error: "section_not_found" }, { status: 404 });
  }

  if (parsed.data.parentId) {
    const parent = await prisma.comment.findFirst({
      where: { id: parsed.data.parentId, proposalId: proposal.id, parentId: null },
      select: { id: true },
    });
    if (!parent) {
      return NextResponse.json({ error: "parent_not_found" }, { status: 404 });
    }
  }

  const branding = await getBranding();

  await prisma.comment.create({
    data: {
      proposalId: proposal.id,
      sectionId: parsed.data.sectionId,
      parentId: parsed.data.parentId,
      authorType: "OWNER",
      authorName: branding.senderName ?? branding.companyName ?? "You",
      authorEmail: branding.senderEmail,
      body: parsed.data.body,
      visibility: parsed.data.visibility,
    },
  });

  return NextResponse.json({
    ok: true,
    threads: await loadThreads(proposal.id, "owner"),
  });
}
