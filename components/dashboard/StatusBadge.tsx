import type { ProposalStatus } from "@prisma/client";

const STYLES: Record<ProposalStatus, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "notice-neutral" },
  SENT: { label: "Sent", className: "bg-ink/[0.07] text-ink-soft" },
  VIEWED: { label: "Viewed", className: "notice-warn" },
  ACCEPTED: { label: "Accepted", className: "notice-success" },
  DECLINED: { label: "Declined", className: "notice-error" },
};

export function StatusBadge({ status }: { status: ProposalStatus }) {
  const style = STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[length:var(--text-meta)] font-medium ${style.className}`}
    >
      {style.label}
    </span>
  );
}
