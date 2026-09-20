import { NextResponse, after } from "next/server";
import { z } from "zod";
import { getRequestIp, getUserAgent } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { notifyFirstView } from "@/lib/notifications";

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
    select: {
      id: true,
      title: true,
      status: true,
      firstViewedAt: true,
      client: { select: { name: true, company: true } },
    },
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
    // A decided proposal keeps its outcome; only open ones advance to VIEWED.
    const nextStatus =
      proposal.status === "DRAFT" || proposal.status === "SENT"
        ? ("VIEWED" as const)
        : proposal.status;

    // Claiming the first view atomically is what makes the notification
    // fire exactly once: two concurrent beacons can't both match
    // `firstViewedAt: null`, so only one update reports a count of 1.
    const claimed = await prisma.proposal.updateMany({
      where: { id: proposal.id, firstViewedAt: null },
      data: { firstViewedAt: now, lastViewedAt: now, status: nextStatus },
    });

    const isFirstView = claimed.count === 1;

    if (!isFirstView) {
      await prisma.proposal.update({
        where: { id: proposal.id },
        data: { lastViewedAt: now, status: nextStatus },
      });
    } else {
      // Runs after the response is sent, so a slow mail provider never delays
      // the client's page or loses the beacon.
      after(() =>
        notifyFirstView({
          id: proposal.id,
          title: proposal.title,
          clientLabel: proposal.client?.company ?? proposal.client?.name ?? null,
        })
      );
    }
  } else {
    await prisma.proposal.update({
      where: { id: proposal.id },
      data: { lastViewedAt: now },
    });
  }

  return NextResponse.json({ ok: true });
}
