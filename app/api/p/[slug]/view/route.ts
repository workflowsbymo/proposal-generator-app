import { NextResponse } from "next/server";
import { z } from "zod";
import { getRequestIp, getUserAgent } from "@/lib/audit";
import { prisma } from "@/lib/db";

const ViewEventSchema = z.object({
  type: z.enum(["page_view", "section_time", "heartbeat"]),
  sessionId: z.string().min(4).max(64),
  sectionId: z.string().max(200).optional(),
  sectionType: z.string().max(60).optional(),
  durationMs: z.number().int().min(0).max(6 * 60 * 60 * 1000).optional(),
});

const PayloadSchema = z.object({
  events: z.array(ViewEventSchema).min(1).max(60),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  // sendBeacon delivers a Blob, so the body is read as text and parsed by hand
  // rather than relying on the request's content type.
  let payload: unknown;
  try {
    payload = JSON.parse(await request.text());
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = PayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const proposal = await prisma.proposal.findUnique({
    where: { slug },
    select: { id: true, status: true, firstViewedAt: true },
  });
  if (!proposal) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const ip = getRequestIp(request);
  const userAgent = getUserAgent(request);
  const now = new Date();

  await prisma.viewEvent.createMany({
    data: parsed.data.events.map((event) => ({
      proposalId: proposal.id,
      sessionId: event.sessionId,
      type: event.type,
      sectionId: event.sectionId,
      sectionType: event.sectionType,
      durationMs: event.durationMs,
      ip,
      userAgent,
    })),
  });

  const hasPageView = parsed.data.events.some((event) => event.type === "page_view");
  if (hasPageView) {
    await prisma.proposal.update({
      where: { id: proposal.id },
      data: {
        firstViewedAt: proposal.firstViewedAt ?? now,
        lastViewedAt: now,
        // A decided proposal keeps its outcome; only open ones advance to VIEWED.
        status:
          proposal.status === "DRAFT" || proposal.status === "SENT"
            ? "VIEWED"
            : proposal.status,
      },
    });
  } else {
    await prisma.proposal.update({
      where: { id: proposal.id },
      data: { lastViewedAt: now },
    });
  }

  return NextResponse.json({ ok: true });
}
