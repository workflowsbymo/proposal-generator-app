import { Resend } from "resend";

/**
 * Notification email, sent to the proposal owner.
 *
 * Nothing here is allowed to throw: every send is best-effort and failures are
 * logged, never surfaced to a client or propagated into the request that
 * triggered it. A dead mail provider must not break signing or payment.
 */

export type Notification = {
  subject: string;
  /** Two or three short lines. */
  lines: string[];
  /** Absolute URL to the proposal's dashboard page. */
  link: string;
  linkLabel?: string;
};

function recipient(): string | null {
  return process.env.ADMIN_EMAIL ?? null;
}

function sender(): string {
  // Resend's shared address works without a verified domain, but only in this
  // exact bare form — adding a display name ("Proposals <onboarding@resend.dev>")
  // is rejected with "The domain is invalid". A display name is fine once
  // RESEND_FROM points at your own verified domain.
  return process.env.RESEND_FROM || "onboarding@resend.dev";
}

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && recipient());
}

function renderText(notification: Notification): string {
  return [...notification.lines, "", notification.link].join("\n");
}

function renderHtml(notification: Notification): string {
  const paragraphs = notification.lines
    .map(
      (line) =>
        `<p style="margin:0 0 10px;font-size:15px;line-height:1.55;color:#2b2620">${escapeHtml(line)}</p>`
    )
    .join("");

  return `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;background:#faf8f4;padding:24px">
  <div style="max-width:520px">
    ${paragraphs}
    <p style="margin:20px 0 0">
      <a href="${notification.link}" style="color:#6f583a;font-size:15px">${escapeHtml(
        notification.linkLabel ?? "Open in dashboard"
      )}</a>
    </p>
  </div>
</div>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendNotification(notification: Notification): Promise<void> {
  const to = recipient();

  if (!process.env.RESEND_API_KEY || !to) {
    // Not configured is a normal state in development, not an error.
    console.info(
      `[email] skipped "${notification.subject}" — ${
        !process.env.RESEND_API_KEY ? "RESEND_API_KEY" : "ADMIN_EMAIL"
      } is not set`
    );
    return;
  }

  try {
    const { data, error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: sender(),
      to: [to],
      subject: notification.subject,
      text: renderText(notification),
      html: renderHtml(notification),
    });

    if (error) {
      console.error(`[email] failed "${notification.subject}": ${error.message}`);
      return;
    }
    // The id is logged because "accepted by Resend" is not "delivered to the
    // inbox": with it you can look the message up and see its delivery status
    // rather than guessing which record belongs to which send.
    console.info(
      `[email] sent "${notification.subject}" to ${to} (resend id ${data?.id ?? "unknown"})`
    );
  } catch (error) {
    console.error(
      `[email] threw sending "${notification.subject}":`,
      error instanceof Error ? error.message : error
    );
  }
}
