"use client";

import type { ProposalStatus } from "@prisma/client";
import Link from "next/link";
import { useState, useTransition } from "react";
import {
  deleteProposal,
  duplicateProposal,
  markAsAccepted,
  markAsSent,
  reopenProposal,
} from "@/app/dashboard/proposals/[id]/actions";

export function ProposalActions({
  proposalId,
  status,
  previewUrl,
}: {
  proposalId: string;
  status: ProposalStatus;
  previewUrl: string;
}) {
  const [pending, startTransition] = useTransition();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const finalized = status === "ACCEPTED" || status === "DECLINED";

  function run(action: () => Promise<void>) {
    startTransition(() => {
      void action();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Link
        href={`/dashboard/proposals/${proposalId}/edit`}
        className="rounded-full border border-rule-strong bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-paper-sunk"
      >
        Edit sections
      </Link>

      <Link
        href={previewUrl}
        target="_blank"
        className="rounded-full border border-rule-strong bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-paper-sunk"
      >
        Preview
      </Link>

      {status === "DRAFT" ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => markAsSent(proposalId))}
          className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          Mark as sent
        </button>
      ) : null}

      {!finalized && status !== "DRAFT" ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => markAsAccepted(proposalId))}
          className="rounded-full border border-rule-strong bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-paper-sunk disabled:opacity-40"
        >
          Mark accepted
        </button>
      ) : null}

      {finalized ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => reopenProposal(proposalId))}
          className="rounded-full border border-rule-strong bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-paper-sunk disabled:opacity-40"
        >
          Reopen
        </button>
      ) : null}

      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => duplicateProposal(proposalId))}
        className="rounded-full border border-rule-strong bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-paper-sunk disabled:opacity-40"
      >
        Duplicate
      </button>

      {confirmingDelete ? (
        <span className="flex items-center gap-2 rounded-full border border-[#fecaca] notice-error px-3 py-1.5 text-sm">
          <span className="">Delete permanently?</span>
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => deleteProposal(proposalId))}
            className="font-medium  underline underline-offset-2 disabled:opacity-40"
          >
            Yes
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(false)}
            className="text-ink-faint"
          >
            Cancel
          </button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmingDelete(true)}
          className="rounded-full px-3 py-2 text-sm text-ink-faint transition-colors hover:"
        >
          Delete
        </button>
      )}
    </div>
  );
}
