import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ensurePayments } from "@/lib/payments";
import { parseProposalContent } from "@/lib/schema/proposal-content";
import { stripe, stripeConfigured, toStripeAmount } from "@/lib/stripe";
import { appBaseUrl } from "@/lib/urls";

const PayRequestSchema = z.object({
  paymentId: z.string().min(1),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  if (!stripeConfigured()) {
    return NextResponse.json(
      { error: "not_configured", detail: "Payments aren't set up yet. Please contact us." },
      { status: 503 }
    );
  }

  const parsed = PayRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const proposal = await prisma.proposal.findUnique({
    where: { slug },
    include: { signature: true, client: { select: { email: true } } },
  });
  if (!proposal) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  // Payment is collected against a signed deal — signing is what makes it final.
  if (proposal.status !== "ACCEPTED") {
    return NextResponse.json(
      {
        error: "not_accepted",
        detail: "This proposal needs to be signed before payment can be taken.",
      },
      { status: 409 }
    );
  }

  const content = parseProposalContent(proposal.content);
  // Same captured total as every other stage; rows already present are untouched.
  await ensurePayments(
    proposal.id,
    proposal.currency,
    content,
    proposal.signature?.acceptedTotal ?? null
  );

  const payment = await prisma.payment.findFirst({
    where: { id: parsed.data.paymentId, proposalId: proposal.id },
  });
  if (!payment) {
    return NextResponse.json({ error: "payment_not_found" }, { status: 404 });
  }
  if (payment.status === "PAID") {
    return NextResponse.json(
      { error: "already_paid", detail: "This instalment has already been paid." },
      { status: 409 }
    );
  }

  const base = appBaseUrl();

  // Prefill the email on Stripe's hosted page: the person signing is the person
  // paying, so the address they typed at signature is the best guess, then the
  // client record. `Signature.typedEmail` is non-nullable but may be an empty
  // string (sections can set requireTypedEmail: false), so blanks are treated
  // as absent — passing "" would be rejected rather than just ignored.
  // Omitting the field entirely makes Stripe collect it, which is the correct
  // fallback. This has no bearing on where notifications go: those always use
  // ADMIN_EMAIL.
  const prefillEmail =
    [proposal.signature?.typedEmail, proposal.client?.email]
      .map((value) => value?.trim())
      .find((value) => value && value.length > 0) ?? undefined;

  try {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      ...(prefillEmail ? { customer_email: prefillEmail } : {}),
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: payment.currency.toLowerCase(),
            unit_amount: toStripeAmount(payment.amount, payment.currency),
            product_data: {
              name: payment.label,
              description: `${proposal.title}${payment.dueLabel ? ` — ${payment.dueLabel}` : ""}`,
            },
          },
        },
      ],
      // The webhook is authoritative, but the return trip also reconciles so a
      // client who waits sees "Paid" without needing the webhook to land first.
      success_url: `${base}/p/${slug}?payment=success&session_id={CHECKOUT_SESSION_ID}#${payment.scheduleId}`,
      cancel_url: `${base}/p/${slug}?payment=cancelled#${payment.scheduleId}`,
      client_reference_id: payment.id,
      metadata: {
        paymentId: payment.id,
        proposalId: proposal.id,
        scheduleId: payment.scheduleId,
      },
    });

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        provider: "stripe",
        providerRef: session.id,
        // Clear a previous failure so a retry doesn't stay red mid-flight.
        status: payment.status === "FAILED" ? "PENDING" : payment.status,
      },
    });

    return NextResponse.json({ ok: true, url: session.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: "stripe_error", detail: `Couldn't start checkout: ${message}` },
      { status: 502 }
    );
  }
}
