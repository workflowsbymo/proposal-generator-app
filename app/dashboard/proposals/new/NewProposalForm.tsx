"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const WAITING_MESSAGES = [
  "Reading your brief…",
  "Structuring the proposal…",
  "Writing the executive summary…",
  "Working out scope and deliverables…",
  "Building the pricing table…",
  "Drafting terms and next steps…",
  "Almost there…",
];

const TONES = [
  { value: "professional", label: "Professional" },
  { value: "warm", label: "Warm" },
  { value: "confident", label: "Confident" },
  { value: "concise", label: "Concise" },
] as const;

export function NewProposalForm() {
  const router = useRouter();
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    if (!generating) return;
    const timer = window.setInterval(() => {
      setMessageIndex((index) => Math.min(index + 1, WAITING_MESSAGES.length - 1));
    }, 9000);
    return () => window.clearInterval(timer);
  }, [generating]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setGenerating(true);
    setMessageIndex(0);
    setError(null);

    try {
      const response = await fetch("/api/proposals/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form.entries())),
      });

      const data = (await response.json().catch(() => null)) as
        | { proposalId?: string; detail?: string }
        | null;

      if (!response.ok || !data?.proposalId) {
        setError(data?.detail ?? "Something went wrong generating the proposal. Please try again.");
        setGenerating(false);
        return;
      }

      router.push(`/dashboard/proposals/${data.proposalId}`);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
      setGenerating(false);
    }
  }

  return (
    <>
      {generating ? (
        <div className="rounded-2xl border border-rule bg-paper px-8 py-16 text-center">
          <span
            aria-hidden
            className="mx-auto block h-7 w-7 animate-spin rounded-full border-2 border-rule border-t-ink"
          />
          <p className="mt-6 font-medium text-ink">{WAITING_MESSAGES[messageIndex]}</p>
          <p className="mt-2 text-sm text-ink-faint">
            Writing a full proposal usually takes under a minute. Please keep this tab open.
          </p>
        </div>
      ) : null}

      {/* The form stays mounted and is merely hidden while generating. Swapping
          it out for the spinner unmounted these uncontrolled inputs, so a failed
          attempt wiped everything the user had typed and the whole brief had to
          be retyped to retry. */}
      <form onSubmit={onSubmit} className={`space-y-6 ${generating ? "hidden" : ""}`}>
      <Card title="Who is it for?">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Client name" required>
            <input name="clientName" required className={inputClass} autoFocus />
          </Field>
          <Field label="Company">
            <input name="clientCompany" className={inputClass} />
          </Field>
          <Field label="Client email" hint="Optional — used to file the proposal under a client">
            <input name="clientEmail" type="email" className={inputClass} />
          </Field>
        </div>
      </Card>

      <Card title="The project">
        <Field label="Project name" required>
          <input name="projectTitle" required className={inputClass} />
        </Field>

        <Field
          label="What does the work involve?"
          required
          hint="A few sentences is plenty. The more specific you are, the better the proposal."
        >
          <textarea name="projectDescription" required rows={5} className={inputClass} />
        </Field>

        <Field label="What problem are they trying to solve?" hint="Optional">
          <textarea name="clientProblem" rows={3} className={inputClass} />
        </Field>

        <Field label="Deliverables they expect" hint="Optional">
          <textarea name="deliverables" rows={3} className={inputClass} />
        </Field>
      </Card>

      <Card title="Money and timing">
        <Field
          label="Pricing and budget"
          hint="Optional. Give a total, a breakdown, or your rates — whatever you know."
        >
          <textarea name="pricingNotes" rows={3} className={inputClass} />
        </Field>

        <Field label="Timeline" hint="Optional. Start date, deadline, or phases.">
          <textarea name="timelineNotes" rows={2} className={inputClass} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Currency">
            <select name="currency" defaultValue="USD" className={inputClass}>
              {["USD", "EUR", "GBP", "CAD", "AUD", "NGN", "ZAR", "INR"].map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Tone">
            <select name="tone" defaultValue="professional" className={inputClass}>
              {TONES.map((tone) => (
                <option key={tone.value} value={tone.value}>
                  {tone.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Card>

      {error ? (
        <p className="whitespace-pre-wrap rounded-xl notice-error px-4 py-3 text-sm ">
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-end gap-4">
        <button
          type="submit"
          className="rounded-full bg-ink px-7 py-3 font-medium text-white transition-opacity hover:opacity-90"
        >
          Generate proposal
        </button>
      </div>
      </form>
    </>
  );
}

const inputClass =
  "w-full rounded-lg border border-rule-strong bg-paper px-3.5 py-2.5 text-ink outline-none transition-colors focus:border-ink";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-rule bg-paper p-6">
      <h2 className="mb-5 font-semibold text-ink">{title}</h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-ink-soft">
        {label}
        {required ? <span className="text-ink-faint"> *</span> : null}
      </span>
      {children}
      {hint ? <span className="mt-1.5 block text-xs text-ink-faint">{hint}</span> : null}
    </label>
  );
}
