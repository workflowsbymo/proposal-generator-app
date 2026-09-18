import Link from "next/link";
import { NewProposalForm } from "./NewProposalForm";

export const metadata = { title: "New proposal" };

export default function NewProposalPage() {
  return (
    <div className="mx-auto max-w-[42rem]">
      <Link href="/dashboard" className="text-sm text-ink-faint transition-colors hover:text-ink">
        ← All proposals
      </Link>

      <div className="mt-5 mb-8">
        <h1 className="text-2xl font-semibold tracking-[-0.01em] text-ink">New proposal</h1>
        <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-faint">
          Tell me about the client and the project. I&apos;ll write the full proposal — summary,
          scope, timeline, pricing, terms and signature — ready for you to review and edit.
        </p>
      </div>

      <NewProposalForm />
    </div>
  );
}
