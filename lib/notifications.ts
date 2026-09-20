import { sendNotification } from "./email";
import { formatMoney } from "./pricing";
import { appBaseUrl } from "./urls";

/**
 * The four owner-facing events. Each builder produces a subject naming the
 * event and the client/project, two or three lines of detail, and a link
 * straight to the proposal's dashboard page.
 *
 * Every function here is fire-and-forget: call them from `after()` so the
 * user-facing request has already returned.
 */

type ProposalRef = {
  id: string;
  title: string;
  clientLabel: string | null;
};

function dashboardLink(proposalId: string): string {
  return `${appBaseUrl()}/dashboard/proposals/${proposalId}`;
}

/** "Lagos Fresh Foods — E-commerce Redesign", or just the title if no client. */
function subjectFor(event: string, proposal: ProposalRef): string {
  const who = proposal.clientLabel ? `${proposal.clientLabel} — ` : "";
  return `${event}: ${who}${proposal.title}`;
}

export async function notifyFirstView(proposal: ProposalRef): Promise<void> {
  await sendNotification({
    subject: subjectFor("Proposal viewed", proposal),
    lines: [
      `${proposal.clientLabel ?? "The client"} opened "${proposal.title}" for the first time.`,
      "Section-by-section attention is now being tracked on the dashboard.",
    ],
    link: dashboardLink(proposal.id),
    linkLabel: "See what they read",
  });
}

export async function notifyClientComment(
  proposal: ProposalRef,
  comment: { authorName: string; sectionTitle: string; body: string; isReply: boolean }
): Promise<void> {
  const excerpt =
    comment.body.length > 400 ? `${comment.body.slice(0, 400)}…` : comment.body;

  await sendNotification({
    subject: subjectFor("New comment", proposal),
    lines: [
      `${comment.authorName} ${comment.isReply ? "replied on" : "commented on"} “${comment.sectionTitle}”.`,
      excerpt,
    ],
    link: dashboardLink(proposal.id),
    linkLabel: "Reply in the editor",
  });
}

export async function notifySigned(
  proposal: ProposalRef,
  signature: { typedName: string; typedEmail: string; acceptedTotal: number | null; currency: string }
): Promise<void> {
  const lines = [
    `${signature.typedName} signed "${proposal.title}".`,
    signature.acceptedTotal !== null
      ? `Accepted total: ${formatMoney(signature.acceptedTotal, signature.currency)}.`
      : "The signed audit record is on the dashboard.",
  ];
  if (signature.typedEmail) {
    lines.push(`Signer email: ${signature.typedEmail}`);
  }

  await sendNotification({
    subject: subjectFor("Signed", proposal),
    lines,
    link: dashboardLink(proposal.id),
    linkLabel: "View the signature record",
  });
}

export async function notifyPaymentPaid(
  proposal: ProposalRef,
  payment: {
    label: string;
    amount: number;
    currency: string;
    /** Totals across the whole schedule, after this payment. */
    paidToDate: number;
    scheduleTotal: number;
    remainingLines: number;
  }
): Promise<void> {
  const fullyPaid = payment.remainingLines === 0;

  await sendNotification({
    subject: subjectFor("Payment received", proposal),
    lines: [
      `${formatMoney(payment.amount, payment.currency)} received for “${payment.label}”.`,
      `Paid to date: ${formatMoney(payment.paidToDate, payment.currency)} of ${formatMoney(
        payment.scheduleTotal,
        payment.currency
      )}.`,
      fullyPaid
        ? "That settles the schedule in full."
        : `${payment.remainingLines} instalment${payment.remainingLines === 1 ? "" : "s"} still outstanding.`,
    ],
    link: dashboardLink(proposal.id),
    linkLabel: "View payments",
  });
}
