"use client";

import { useState } from "react";
import { SectionSchema, type Section } from "@/lib/schema/sections";
import { summarizeSection } from "./section-summary";

const SUGGESTIONS = [
  "Make this more concise",
  "Emphasise ROI",
  "Make the tone more confident",
  "Add more specific detail",
];

export function RewritePanel({
  proposalId,
  section,
  currency,
  onCancel,
  onAccept,
}: {
  proposalId: string;
  section: Section;
  currency: string;
  onCancel: () => void;
  onAccept: (rewritten: Section) => void;
}) {
  const [instruction, setInstruction] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposed, setProposed] = useState<Section | null>(null);

  async function requestRewrite() {
    setPending(true);
    setError(null);
    setProposed(null);

    try {
      const response = await fetch(`/api/proposals/${proposalId}/rewrite-section`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sectionId: section.id, instruction: instruction.trim() }),
      });

      const data = (await response.json().catch(() => null)) as
        | { section?: unknown; detail?: string }
        | null;

      if (!response.ok) {
        setError(data?.detail ?? "The rewrite failed. Please try again.");
        return;
      }

      const parsed = SectionSchema.safeParse(data?.section);
      if (!parsed.success) {
        setError("The rewrite came back in an unexpected shape. Please try again.");
        return;
      }
      setProposed(parsed.data);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  const currentFields = summarizeSection(section, currency);
  const proposedFields = proposed ? summarizeSection(proposed, currency) : null;

  return (
    <div className="border-t border-rule bg-tint px-4 py-4">
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-ink-soft">
          What should change about this section?
        </span>
        <textarea
          value={instruction}
          onChange={(event) => setInstruction(event.target.value)}
          rows={2}
          autoFocus
          placeholder="e.g. make this more concise"
          className="w-full rounded-lg border border-rule-strong bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-ink"
        />
      </label>

      <div className="mt-2.5 flex flex-wrap gap-2">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => setInstruction(suggestion)}
            className="rounded-full border border-rule-strong bg-surface px-3 py-1 text-xs text-ink-soft transition-colors hover:bg-tint"
          >
            {suggestion}
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-4">
        <button
          type="button"
          disabled={instruction.trim().length < 3 || pending}
          onClick={requestRewrite}
          className="rounded-full bg-ink px-5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {pending ? "Rewriting…" : proposed ? "Try another instruction" : "Rewrite"}
        </button>
        <button type="button" onClick={onCancel} className="text-sm text-ink-faint hover:text-ink">
          Close
        </button>
      </div>

      {error ? (
        <p className="mt-4 whitespace-pre-wrap rounded-lg bg-[#fef2f2] px-4 py-3 text-sm text-[#b91c1c]">
          {error}
        </p>
      ) : null}

      {proposed && proposedFields ? (
        <div className="mt-5 rounded-xl border border-rule bg-surface p-4">
          <p className="text-sm font-medium text-ink">Proposed rewrite</p>
          <p className="mt-1 text-xs text-ink-faint">
            Nothing has changed yet. Review it, then accept or discard.
          </p>

          <dl className="mt-4 space-y-4">
            {proposedFields.map((field, index) => {
              const before = currentFields[index]?.value ?? "";
              const changed = before.trim() !== field.value.trim();
              if (!changed && !field.value.trim()) return null;

              return (
                <div key={field.label}>
                  <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                    {field.label}
                    {changed ? (
                      <span className="ml-2 font-medium normal-case tracking-normal text-accent">
                        changed
                      </span>
                    ) : null}
                  </dt>
                  {changed && before.trim() ? (
                    <dd className="mt-1.5 whitespace-pre-wrap text-[0.8rem] leading-relaxed text-ink-faint line-through decoration-ink-faint/40">
                      {before}
                    </dd>
                  ) : null}
                  <dd
                    className={`mt-1.5 whitespace-pre-wrap text-sm leading-relaxed ${
                      changed ? "text-ink" : "text-ink-faint"
                    }`}
                  >
                    {field.value || <span className="italic">(empty)</span>}
                  </dd>
                </div>
              );
            })}
          </dl>

          <div className="mt-5 flex items-center gap-4 border-t border-rule pt-4">
            <button
              type="button"
              onClick={() => onAccept(proposed)}
              className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              Accept rewrite
            </button>
            <button
              type="button"
              onClick={() => setProposed(null)}
              className="text-sm text-ink-faint hover:text-ink"
            >
              Discard
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
