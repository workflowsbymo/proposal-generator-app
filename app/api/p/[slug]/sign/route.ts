import { NextResponse, after } from "next/server";
import { z } from "zod";
import { getRequestIp, getUserAgent, hashContent } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { notifySigned } from "@/lib/notifications";
import { defaultSelection, pricingTotalFor } from "@/lib/payments";
import { parseProposalContent } from "@/lib/schema/proposal-content";

const MAX_SIGNATURE_BYTES = 400_000;

const SignRequestSchema = z.object({
  typedName: z.string().trim().min(2).max(120),
  typedEmail: z.string().trim().email().max(200).or(z.literal("")),
  signatureImageDataUrl: z
    .string()
    .startsWith("data:image/png;base64,")
    .max(MAX_SIGNATURE_BYTES),
  consentAccepted: z.literal(true),
  /**
   * Which optional pricing items the client had ticked. Optional so an older
   * client bundle can still sign; absent means "use the proposal's defaults".
   */
  selectedPricingItemIds: z.array(z.string().min(1)).max(200).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const parsed = SignRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const tooLarge = parsed.error.issues.some(
      (issue) => issue.path[0] === "signatureImageDataUrl" && issue.code === "too_big"
    );
    return NextResponse.json(
      {
        error: tooLarge ? "signature_too_large" : "invalid_payload",
        detail: tooLarge
          ? "That signature image is too large to store. Please clear it and sign again."
          : "Please check your name, email and signature, then try again.",
      },
      { status: 400 }
    );
  }

  const proposal = await prisma.proposal.findUnique({
    where: { slug },
    include: { signature: true, client: { select: { name: true, company: true } } },
  });
  if (!proposal) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  if (proposal.status === "ACCEPTED" || proposal.status === "DECLINED" || proposal.signature) {
    return NextResponse.json({ error: "already_finalized" }, { status: 409 });
  }

  if (proposal.expiresAt && proposal.expiresAt.getTime() < Date.now()) {
    return NextResponse.json({ error: "expired" }, { status: 409 });
  }

  const content = parseProposalContent(proposal.content);
  const signatureSection = content.sections.find(
    (section) => section.type === "signature_block"
  );

  // The client sends which items were ticked; the total itself is computed here
  // from the stored proposal, so a tampered request can't set its own price.
  const selectedItemIds =
    parsed.data.selectedPricingItemIds ?? defaultSelection(content);
  const capturedTotal = pricingTotalFor(content, selectedItemIds);

  const signedAt = new Date();

  // One nested write rather than a multi-statement transaction. Holding a
  // transaction open across several round trips to a remote database blew
  // Prisma's 5s transaction timeout (P2028) on slow links, rolling the whole
  // signature back; a nested create is atomic server-side in a single trip.
  //
  // The status filter closes the double-sign race: if another request accepted
  // or declined in the meantime, no row matches and Prisma raises P2025.
  try {
    await prisma.proposal.update({
      where: {
        id: proposal.id,
        status: { notIn: ["ACCEPTED", "DECLINED"] },
      },
      data: {
        status: "ACCEPTED",
        acceptedAt: signedAt,
        signature: {
          create: {
            typedName: parsed.data.typedName,
            typedEmail: parsed.data.typedEmail,
            signatureImage: parsed.data.signatureImageDataUrl,
            // Stored verbatim: what the signer actually agreed to, not today's copy.
            consentText:
              signatureSection && signatureSection.type === "signature_block"
                ? signatureSection.consentText
                : "Consent text unavailable",
            contentSnapshotHash: hashContent(proposal.content),
            acceptedTotal: capturedTotal,
            selectedPricingItemIds: selectedItemIds,
            ip: getRequestIp(request),
            userAgent: getUserAgent(request),
            createdAt: signedAt,
          },
        },
      },
    });
  } catch (error) {
    if (isAlreadyFinalized(error)) {
      return NextResponse.json({ error: "already_finalized" }, { status: 409 });
    }
    throw error;
  }

  // Reached only when the conditional update above actually flipped the status,
  // so a second signing attempt (409) never sends a second email.
  after(() =>
    notifySigned(
      {
        id: proposal.id,
        title: proposal.title,
        clientLabel: proposal.client?.company ?? proposal.client?.name ?? null,
      },
      {
        typedName: parsed.data.typedName,
        typedEmail: parsed.data.typedEmail,
        acceptedTotal: capturedTotal,
        currency: proposal.currency,
      }
    )
  );

  return NextResponse.json({ ok: true, acceptedAt: signedAt.toISOString() });
}

/** P2025: no row matched the status filter. P2002: a signature row already exists. */
function isAlreadyFinalized(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  return code === "P2025" || code === "P2002";
}
