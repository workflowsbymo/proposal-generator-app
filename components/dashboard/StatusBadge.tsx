import type { ProposalStatus } from "@prisma/client";

const STYLES: Record<ProposalStatus, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-ink/[0.06] text-ink-soft" },
  SENT: { label: "Sent", className: "bg-[#eff6ff] text-[#1d4ed8]" },
  VIEWED: { label: "Viewed", className: "bg-[#f5f3ff] text-[#6d28d9]" },
  ACCEPTED: { label: "Accepted", className: "bg-[#f0fdf4] text-[#15803d]" },
  DECLINED: { label: "Declined", className: "bg-[#fef2f2] text-[#b91c1c]" },
};

export function StatusBadge({ status }: { status: ProposalStatus }) {
  const style = STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${style.className}`}
    >
      {style.label}
    </span>
  );
}
