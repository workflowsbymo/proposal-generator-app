import Link from "next/link";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { prisma } from "@/lib/db";

export const metadata = { title: "Clients" };
export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const clients = await prisma.client.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      proposals: {
        orderBy: { updatedAt: "desc" },
        select: { id: true, title: true, status: true },
      },
    },
  });

  if (!clients.length) {
    return (
      <div className="rounded-2xl border border-rule bg-surface px-8 py-16 text-center">
        <h1 className="text-lg font-semibold text-ink">No clients yet</h1>
        <p className="mx-auto mt-2 max-w-[28rem] text-[0.95rem] leading-relaxed text-ink-faint">
          Clients are created automatically when you generate a proposal for them.
        </p>
        <Link
          href="/dashboard/proposals/new"
          className="mt-7 inline-block rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          New proposal
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-2xl font-semibold tracking-[-0.01em] text-ink">Clients</h1>
        <p className="mt-1.5 text-[0.95rem] text-ink-faint">
          {clients.length} {clients.length === 1 ? "client" : "clients"}
        </p>
      </div>

      <div className="space-y-4">
        {clients.map((client) => (
          <section key={client.id} className="rounded-2xl border border-rule bg-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold text-ink">
                  {client.company ?? client.name}
                </h2>
                <p className="mt-1 text-sm text-ink-faint">
                  {[client.company ? client.name : null, client.email, client.phone]
                    .filter(Boolean)
                    .join(" · ") || "No contact details"}
                </p>
              </div>
              <p className="text-sm text-ink-faint">
                {client.proposals.length}{" "}
                {client.proposals.length === 1 ? "proposal" : "proposals"}
              </p>
            </div>

            {client.proposals.length ? (
              <ul className="mt-5 divide-y divide-rule border-t border-rule">
                {client.proposals.map((proposal) => (
                  <li key={proposal.id} className="flex items-center justify-between gap-4 py-3">
                    <Link
                      href={`/dashboard/proposals/${proposal.id}`}
                      className="truncate text-[0.95rem] text-ink transition-colors hover:text-accent"
                    >
                      {proposal.title}
                    </Link>
                    <StatusBadge status={proposal.status} />
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>
    </div>
  );
}
