"use client";

import { useState } from "react";
import { Markdown } from "@/components/proposal/Markdown";
import { usePricingSelection } from "@/components/proposal/PricingSelectionProvider";
import { SignaturePad } from "@/components/proposal/SignaturePad";
import type { SignatureBlockSection as SignatureBlockSectionData } from "@/lib/schema/sections";
import { SectionHeading, SectionShell } from "./SectionShell";

export type SignatureRecord = {
  typedName: string;
  createdAt: string;
  signatureImage: string;
};

type Outcome = "accepted" | "declined" | null;

export function SignatureBlockSection({
  section,
  slug,
  finalized,
  signingClosed,
  existingSignature,
}: {
  section: SignatureBlockSectionData;
  slug: string;
  /** "accepted" / "declined" when the proposal was already actioned. */
  finalized: Outcome;
  /** Expired: still readable, no longer signable. */
  signingClosed: boolean;
  existingSignature: SignatureRecord | null;
}) {
  // What the client actually has ticked in the pricing table right now — sent
  // with the signature so the accepted total is the one they were looking at.
  const { selectedIds } = usePricingSelection();
  const [outcome, setOutcome] = useState<Outcome>(finalized);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (outcome === "accepted") {
    return (
      <SectionShell id={section.id} type={section.type} tone="tint">
        <AcceptedCard signature={existingSignature} typedName={name} />
      </SectionShell>
    );
  }

  if (outcome === "declined") {
    return (
      <SectionShell id={section.id} type={section.type} tone="tint">
        <div className="rounded-xl border border-rule bg-surface p-8 text-center">
          <h2 className="text-lg font-semibold text-ink">Proposal declined</h2>
          <p className="mt-2 text-ink-soft">
            Thanks for letting us know. We&apos;ll follow up if there&apos;s anything we can adjust.
          </p>
        </div>
      </SectionShell>
    );
  }

  if (signingClosed) {
    return (
      <SectionShell id={section.id} type={section.type} tone="tint">
        <div className="rounded-xl border border-rule bg-surface p-8 text-center">
          <h2 className="text-lg font-semibold text-ink">Signing is closed</h2>
          <p className="mt-2 text-ink-soft">
            This proposal has expired. Get in touch and we&apos;ll send you an updated version.
          </p>
        </div>
      </SectionShell>
    );
  }

  const canSubmit =
    name.trim().length > 1 &&
    (!section.requireTypedEmail || /.+@.+\..+/.test(email)) &&
    consent &&
    Boolean(signature) &&
    !submitting;

  async function accept() {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/p/${slug}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          typedName: name.trim(),
          typedEmail: email.trim(),
          signatureImageDataUrl: signature,
          consentAccepted: true,
          selectedPricingItemIds: selectedIds,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string; detail?: string }
          | null;

        if (data?.error === "already_finalized") {
          setError("This proposal has already been signed or declined.");
        } else if (data?.error === "expired") {
          setError("This proposal has expired, so it can no longer be signed.");
        } else if (data?.detail) {
          // Prefer the server's reason — a blanket message here previously hid
          // the real cause and made a failure impossible to diagnose.
          setError(data.detail);
        } else {
          setError(
            `Your signature couldn't be submitted (error ${response.status}). Please try again, or contact us if it keeps happening.`
          );
        }
        return;
      }
      setOutcome("accepted");
    } catch {
      setError("We couldn't reach the server. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function decline() {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/p/${slug}/decline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: declineReason.trim() || undefined }),
      });
      if (!response.ok) {
        setError("Something went wrong. Please try again.");
        return;
      }
      setOutcome("declined");
    } catch {
      setError("We couldn't reach the server. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SectionShell id={section.id} type={section.type} tone="tint">
      <SectionHeading>{section.heading ?? "Accept this proposal"}</SectionHeading>
      {section.intro ? <Markdown className="mb-10">{section.intro}</Markdown> : null}

      <div className="rounded-xl border border-rule bg-surface p-6 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Full name">
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              className="w-full rounded-lg border border-rule-strong px-3.5 py-2.5 text-ink outline-none focus:border-accent focus:ring-2 focus:ring-[color-mix(in_srgb,var(--color-accent)_25%,white)]"
            />
          </Field>
          {section.requireTypedEmail ? (
            <Field label="Email">
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                className="w-full rounded-lg border border-rule-strong px-3.5 py-2.5 text-ink outline-none focus:border-accent focus:ring-2 focus:ring-[color-mix(in_srgb,var(--color-accent)_25%,white)]"
              />
            </Field>
          ) : null}
        </div>

        <div className="mt-6">
          <p className="mb-2 text-sm font-medium text-ink-soft">Signature</p>
          <SignaturePad onChange={setSignature} disabled={submitting} />
        </div>

        <label className="mt-6 flex cursor-pointer gap-3 text-[0.95rem] leading-relaxed text-ink-soft">
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            className="mt-1 h-[18px] w-[18px] shrink-0 cursor-pointer accent-[var(--color-accent)]"
          />
          <span>{section.consentText}</span>
        </label>

        {error ? (
          <p className="mt-5 rounded-lg bg-[#fef2f2] px-4 py-3 text-sm text-[#b91c1c]">{error}</p>
        ) : null}

        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            onClick={accept}
            disabled={!canSubmit}
            className="rounded-full bg-accent px-7 py-3 font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? "Submitting…" : "Accept & sign"}
          </button>

          {section.allowDecline ? (
            <button
              type="button"
              onClick={() => setDeclineOpen((open) => !open)}
              className="text-sm text-ink-faint underline-offset-2 hover:text-ink hover:underline"
            >
              Decline this proposal
            </button>
          ) : null}
        </div>

        {declineOpen ? (
          <div className="mt-6 border-t border-rule pt-6">
            <Field label="Anything we should know? (optional)">
              <textarea
                value={declineReason}
                onChange={(event) => setDeclineReason(event.target.value)}
                rows={3}
                className="w-full rounded-lg border border-rule-strong px-3.5 py-2.5 text-ink outline-none focus:border-accent focus:ring-2 focus:ring-[color-mix(in_srgb,var(--color-accent)_25%,white)]"
              />
            </Field>
            <button
              type="button"
              onClick={decline}
              disabled={submitting}
              className="mt-4 rounded-full border border-rule-strong px-6 py-2.5 text-sm font-medium text-ink hover:bg-tint disabled:opacity-40"
            >
              Confirm decline
            </button>
          </div>
        ) : null}
      </div>
    </SectionShell>
  );
}

function AcceptedCard({
  signature,
  typedName,
}: {
  signature: SignatureRecord | null;
  typedName: string;
}) {
  const name = signature?.typedName ?? typedName;
  const signedAt = signature?.createdAt ? new Date(signature.createdAt) : new Date();

  return (
    <div className="rounded-xl border border-rule bg-surface p-8">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#dcfce7]"
        >
          <svg viewBox="0 0 12 12" className="h-4 w-4 text-[#15803d]" fill="none">
            <path
              d="M2.5 6.2l2.2 2.2 4.8-4.8"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <h2 className="text-lg font-semibold text-ink">Accepted</h2>
      </div>

      <p className="mt-3 text-ink-soft">
        Signed by <span className="font-medium text-ink">{name}</span> on{" "}
        {signedAt.toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })}
        .
      </p>

      {signature?.signatureImage ? (
        <div className="mt-6 border-t border-rule pt-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={signature.signatureImage}
            alt={`Signature of ${name}`}
            className="h-20 w-auto"
          />
        </div>
      ) : null}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-ink-soft">{label}</span>
      {children}
    </label>
  );
}
