"use client";

import { useCallback, useState } from "react";
import { saveSections } from "@/app/dashboard/proposals/[id]/edit/actions";
import { SectionComments } from "@/components/comments/SectionComments";
import { createEmptySection } from "@/lib/schema/section-defaults";
import { SECTION_TYPE_LABELS, type Section, type SectionType } from "@/lib/schema/sections";
import { AddSectionMenu } from "./AddSectionMenu";
import { RewritePanel } from "./RewritePanel";
import { sectionPreview, sectionTitle } from "./section-summary";

type SaveState = { status: "idle" | "saving" | "saved" | "error"; message?: string };

export function SectionEditor({
  proposalId,
  proposalTitle,
  currency,
  initialSections,
}: {
  proposalId: string;
  proposalTitle: string;
  currency: string;
  initialSections: Section[];
}) {
  const [sections, setSections] = useState<Section[]>(initialSections);
  const [save, setSave] = useState<SaveState>({ status: "idle" });
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [confirmingRemove, setConfirmingRemove] = useState<string | null>(null);
  const [rewritingId, setRewritingId] = useState<string | null>(null);

  /** Optimistic: the list updates immediately, then reverts if the save fails. */
  const commit = useCallback(
    async (next: Section[], previous: Section[]) => {
      setSections(next);
      setSave({ status: "saving" });
      const result = await saveSections(proposalId, next);
      if (result.ok) {
        setSave({ status: "saved" });
        window.setTimeout(
          () => setSave((current) => (current.status === "saved" ? { status: "idle" } : current)),
          2200
        );
      } else {
        setSections(previous);
        setSave({ status: "error", message: result.error });
      }
    },
    [proposalId]
  );

  function move(from: number, to: number) {
    if (to < 0 || to >= sections.length || from === to) return;
    const previous = sections;
    const next = [...sections];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved!);
    void commit(next, previous);
  }

  function addSection(type: SectionType, position: number) {
    const previous = sections;
    const created = createEmptySection(type, {
      existingIds: sections.map((section) => section.id),
      proposalTitle,
    });
    const next = [...sections];
    next.splice(position, 0, created);
    void commit(next, previous);
  }

  function removeSection(sectionId: string) {
    const previous = sections;
    setConfirmingRemove(null);
    void commit(
      sections.filter((section) => section.id !== sectionId),
      previous
    );
  }

  function applyRewrite(rewritten: Section) {
    const previous = sections;
    setRewritingId(null);
    void commit(
      sections.map((section) => (section.id === rewritten.id ? rewritten : section)),
      previous
    );
  }

  return (
    <div>
      <div className="mb-5 flex h-6 items-center justify-between gap-4">
        <p className="text-sm text-ink-faint">
          {sections.length} {sections.length === 1 ? "section" : "sections"} · changes save
          automatically
        </p>
        <SaveIndicator state={save} />
      </div>

      {save.status === "error" && save.message ? (
        <p className="mb-5 whitespace-pre-wrap rounded-xl bg-[#fef2f2] px-4 py-3 text-sm text-[#b91c1c]">
          {save.message}
        </p>
      ) : null}

      <AddSectionDivider onAdd={(type) => addSection(type, 0)} label="Add section at the top" />

      <ol>
        {sections.map((section, index) => {
          const isDragging = dragIndex === index;
          const isDropTarget = dropIndex === index && dragIndex !== null && dragIndex !== index;

          return (
            <li key={section.id}>
              <div
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDropIndex(null);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDropIndex(index);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragIndex !== null) move(dragIndex, index);
                  setDragIndex(null);
                  setDropIndex(null);
                }}
                className={`rounded-xl border bg-surface transition-colors ${
                  isDropTarget ? "border-accent" : "border-rule"
                } ${isDragging ? "opacity-50" : ""}`}
              >
                <div className="flex items-start gap-3 p-4">
                  <span
                    aria-hidden
                    title="Drag to reorder"
                    className="mt-1 cursor-grab select-none px-1 text-ink-faint active:cursor-grabbing"
                  >
                    ⠿
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <span className="font-medium text-ink">{sectionTitle(section)}</span>
                      <span className="rounded-full bg-ink/[0.05] px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-[0.1em] text-ink-faint">
                        {SECTION_TYPE_LABELS[section.type]}
                      </span>
                    </div>
                    {sectionPreview(section, currency) ? (
                      <p className="mt-1.5 truncate text-sm text-ink-faint">
                        {sectionPreview(section, currency)}
                      </p>
                    ) : (
                      <p className="mt-1.5 text-sm italic text-ink-faint">
                        Empty — use Rewrite with AI to write it
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <IconButton
                      label="Move up"
                      disabled={index === 0}
                      onClick={() => move(index, index - 1)}
                    >
                      ↑
                    </IconButton>
                    <IconButton
                      label="Move down"
                      disabled={index === sections.length - 1}
                      onClick={() => move(index, index + 1)}
                    >
                      ↓
                    </IconButton>
                    <button
                      type="button"
                      onClick={() =>
                        setRewritingId((current) => (current === section.id ? null : section.id))
                      }
                      className="ml-1 rounded-full border border-rule-strong px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-tint"
                    >
                      Rewrite with AI
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingRemove(section.id)}
                      className="rounded-full px-2.5 py-1.5 text-xs text-ink-faint transition-colors hover:text-[#b91c1c]"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {confirmingRemove === section.id ? (
                  <div className="border-t border-[#fecaca] bg-[#fef2f2] px-4 py-3">
                    <p className="text-sm text-[#b91c1c]">
                      Remove “{sectionTitle(section)}”? The client sees this change immediately,
                      including on a proposal they&apos;ve already opened or signed.
                    </p>
                    <div className="mt-3 flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => removeSection(section.id)}
                        className="rounded-full bg-[#b91c1c] px-4 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
                      >
                        Remove section
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingRemove(null)}
                        className="text-xs text-ink-faint hover:text-ink"
                      >
                        Keep it
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="border-t border-rule px-4 pb-1">
                  <SectionComments sectionId={section.id} />
                </div>

                {rewritingId === section.id ? (
                  <RewritePanel
                    proposalId={proposalId}
                    section={section}
                    currency={currency}
                    onCancel={() => setRewritingId(null)}
                    onAccept={applyRewrite}
                  />
                ) : null}
              </div>

              <AddSectionDivider
                onAdd={(type) => addSection(type, index + 1)}
                label={`Add section after ${sectionTitle(section)}`}
              />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function AddSectionDivider({
  onAdd,
  label,
}: {
  onAdd: (type: SectionType) => void;
  label: string;
}) {
  return (
    <div className="group relative flex h-9 items-center justify-center">
      <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-rule opacity-0 transition-opacity group-hover:opacity-100" />
      <AddSectionMenu onSelect={onAdd} label={label} />
    </div>
  );
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="h-7 w-7 rounded-full text-ink-faint transition-colors hover:bg-tint hover:text-ink disabled:opacity-25 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}

function SaveIndicator({ state }: { state: SaveState }) {
  if (state.status === "saving") {
    return <span className="text-sm text-ink-faint">Saving…</span>;
  }
  if (state.status === "saved") {
    return <span className="text-sm text-[#15803d]">Saved</span>;
  }
  if (state.status === "error") {
    return <span className="text-sm text-[#b91c1c]">Not saved</span>;
  }
  return null;
}
