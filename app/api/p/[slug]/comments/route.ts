import { NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { loadThreads, sectionTitleFor } from "@/lib/comments";
import { notifyClientComment } from "@/lib/notifications";
import { parseProposalContent } from "@/lib/schema/proposal-content";

const PostCommentSchema = z.object({
  sectionId: z.string().min(1).max(200),
  authorName: z.string().trim().min(1).max(120),
  authorEmail: z.string().trim().email().max(200).optional().or(z.literal("")),
  body: z.string().trim().min(1).max(5000),
  parentId: z.string().min(1).optional(),
});

async function findProposal(slug: string) {
  return prisma.proposal.findUnique({
    where: { slug },
    select: {
      id: true,
      title: true,
      content: true,
      client: { select: { name: true, company: true } },
    },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const proposal = await findProposal(slug);
  if (!proposal) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  // "client" audience: internal comments are filtered out at the query.
  return NextResponse.json({ threads: await loadThreads(proposal.id, "client") });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const parsed = PostCommentSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_payload", detail: "Please add your name and a comment." },
      { status: 400 }
    );
  }

  const proposal = await findProposal(slug);
  if (!proposal) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  // The comment must anchor to a section that actually exists.
  const content = parseProposalContent(proposal.content);
  if (!content.sections.some((section) => section.id === parsed.data.sectionId)) {
    return NextResponse.json({ error: "section_not_found" }, { status: 404 });
  }

  if (parsed.data.parentId) {
    // A reply is only allowed onto a thread this client can actually see.
    // Looking up with visibility CLIENT means replying to an internal comment
    // is indistinguishable from replying to one that doesn't exist.
    const parent = await prisma.comment.findFirst({
      where: {
        id: parsed.data.parentId,
        proposalId: proposal.id,
        visibility: "CLIENT",
        parentId: null,
      },
      select: { id: true },
    });
    if (!parent) {
      return NextResponse.json({ error: "parent_not_found" }, { status: 404 });
    }
  }

  await prisma.comment.create({
    data: {
      proposalId: proposal.id,
      sectionId: parsed.data.sectionId,
      parentId: parsed.data.parentId,
      authorType: "CLIENT",
      authorName: parsed.data.authorName,
      authorEmail: parsed.data.authorEmail || null,
      body: parsed.data.body,
      // Forced, never taken from the request: a client cannot post an internal
      // note, and cannot escalate one either.
      visibility: "CLIENT",
    },
  });

  // Only client comments notify — the owner already knows about their own.
  after(() =>
    notifyClientComment(
      {
        id: proposal.id,
        title: proposal.title,
        clientLabel: proposal.client?.company ?? proposal.client?.name ?? null,
      },
      {
        authorName: parsed.data.authorName,
        sectionTitle: sectionTitleFor(content.sections, parsed.data.sectionId),
        body: parsed.data.body,
        isReply: Boolean(parsed.data.parentId),
      }
    )
  );

  return NextResponse.json({
    ok: true,
    threads: await loadThreads(proposal.id, "client"),
  });
}
