"use client";

import { useState } from "react";
import type { CommentView } from "@/lib/comments";
import { useComments } from "./CommentsProvider";

/**
 * The comment affordance for one section: a count button that opens the thread
 * list inline. Renders nothing when there's no CommentsProvider above it.
 */
export function SectionComments({ sectionId }: { sectionId: string }) {
  const comments = useComments();
  if (!comments) return null;

  const { audience, threads, openSectionId, setOpenSectionId } = comments;
  const sectionThreads = threads.filter((thread) => thread.sectionId === sectionId);
  const total = sectionThreads.reduce((sum, thread) => sum + 1 + thread.replies.length, 0);
  const unresolved = sectionThreads.filter((thread) => thread.resolvedAt === null).length;
  const isOpen = openSectionId === sectionId;

  return (
    <div className="no-print mt-8">
      <button
        type="button"
        onClick={() => setOpenSectionId(isOpen ? null : sectionId)}
        className="inline-flex items-center gap-2 rounded-full border border-rule-strong bg-surface px-3.5 py-1.5 text-sm text-ink-soft transition-colors hover:bg-tint"
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor">
          <path
            d="M2.5 3.5h11v8h-6l-3 2.5v-2.5h-2z"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {total === 0 ? "Comment" : total === 1 ? "1 comment" : `${total} comments`}
        {unresolved > 0 && total > 0 ? (
          <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-label="unresolved" />
        ) : null}
      </button>

      {isOpen ? (
        <div className="mt-4 rounded-xl border border-rule bg-surface p-5">
          {sectionThreads.length ? (
            <ul className="mb-5 space-y-4">
              {sectionThreads.map((thread) => (
                <li key={thread.id}>
                  <Thread thread={thread} sectionId={sectionId} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mb-5 text-sm text-ink-faint">
              {audience === "owner"
                ? "No comments on this section yet."
                : "No comments yet. Add a question or note about this section."}
            </p>
          )}

          <Composer sectionId={sectionId} />
        </div>
      ) : null}
    </div>
  );
}

function Thread({ thread, sectionId }: { thread: CommentView; sectionId: string }) {
  const comments = useComments()!;
  const { audience, setResolved } = comments;
  const [replying, setReplying] = useState(false);
  const resolved = thread.resolvedAt !== null;

  return (
    <div
      className={`rounded-lg border p-4 transition-opacity ${
        resolved ? "border-rule bg-tint opacity-70" : "border-rule bg-surface"
      }`}
    >
      <CommentBody comment={thread} />

      {thread.replies.length ? (
        <ul className="mt-4 space-y-3 border-l-2 border-rule pl-4">
          {thread.replies.map((reply) => (
            <li key={reply.id}>
              <CommentBody comment={reply} />
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-3.5 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => setReplying((open) => !open)}
          className="text-xs font-medium text-ink-faint hover:text-ink"
        >
          {replying ? "Cancel reply" : "Reply"}
        </button>

        {audience === "owner" ? (
          <button
            type="button"
            onClick={() => void setResolved(thread.id, !resolved)}
            className="text-xs font-medium text-ink-faint hover:text-ink"
          >
            {resolved ? "Reopen" : "Mark resolved"}
          </button>
        ) : null}

        {resolved ? (
          <span className="rounded-full bg-[#f0fdf4] px-2 py-0.5 text-xs font-medium text-[#15803d]">
            Resolved
          </span>
        ) : null}
      </div>

      {replying ? (
        <div className="mt-4 border-t border-rule pt-4">
          <Composer
            sectionId={sectionId}
            parentId={thread.id}
            // A reply to a client-visible thread starts on client-visible, but
            // the choice is still shown and must be confirmed.
            defaultVisibility={thread.visibility}
            onDone={() => setReplying(false)}
          />
        </div>
      ) : null}
    </div>
  );
}

function CommentBody({ comment }: { comment: CommentView }) {
  const audience = useComments()!.audience;
  const isInternal = comment.visibility === "INTERNAL";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-ink">{comment.authorName}</span>
        <span className="text-xs text-ink-faint">
          {comment.authorType === "OWNER" ? "you" : "client"}
        </span>
        {/* Internal badges only ever render on the dashboard — the client
            payload contains no internal comments at all. */}
        {audience === "owner" ? (
          isInternal ? (
            <span className="rounded-full bg-[#fffbeb] px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-[#92400e]">
              Internal note
            </span>
          ) : (
            <span className="rounded-full bg-[#eff6ff] px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-[#1d4ed8]">
              Visible to client
            </span>
          )
        ) : null}
        <span className="text-xs text-ink-faint">
          {new Date(comment.createdAt).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </span>
      </div>
      <p className="mt-1.5 whitespace-pre-wrap text-[0.95rem] leading-relaxed text-ink-soft">
        {comment.body}
      </p>
    </div>
  );
}

function Composer({
  sectionId,
  parentId,
  defaultVisibility,
  onDone,
}: {
  sectionId: string;
  parentId?: string;
  defaultVisibility?: "INTERNAL" | "CLIENT";
  onDone?: () => void;
}) {
  const { audience, post, rememberedName, setRememberedName } = useComments()!;
  const [body, setBody] = useState("");
  const [name, setName] = useState(rememberedName);
  const [visibility, setVisibility] = useState<"INTERNAL" | "CLIENT" | null>(
    defaultVisibility ?? null
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needsName = audience === "client";
  const canSubmit =
    body.trim().length > 0 &&
    (!needsName || name.trim().length > 0) &&
    (audience === "client" || visibility !== null) &&
    !pending;

  async function submit() {
    setPending(true);
    setError(null);

    const result = await post({
      sectionId,
      parentId,
      body: body.trim(),
      ...(audience === "owner"
        ? { visibility: visibility! }
        : { authorName: name.trim() }),
    });

    setPending(false);
    if (!result.ok) {
      setError(result.error ?? "Couldn't post that comment.");
      return;
    }
    if (needsName) setRememberedName(name.trim());
    setBody("");
    onDone?.();
  }

  return (
    <div>
      {needsName ? (
        <label className="mb-3 block">
          <span className="mb-1.5 block text-xs font-medium text-ink-soft">Your name</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="w-full rounded-lg border border-rule-strong bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </label>
      ) : null}

      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={3}
        placeholder={parentId ? "Write a reply…" : "Add a comment about this section…"}
        className="w-full rounded-lg border border-rule-strong bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
      />

      {audience === "owner" ? (
        <fieldset className="mt-3">
          <legend className="mb-2 text-xs font-medium text-ink-soft">
            Who can see this?
          </legend>
          <div className="flex flex-wrap gap-2">
            <VisibilityOption
              label="Internal note"
              hint="Only you"
              selected={visibility === "INTERNAL"}
              onSelect={() => setVisibility("INTERNAL")}
            />
            <VisibilityOption
              label="Visible to client"
              hint="Shows on the proposal"
              selected={visibility === "CLIENT"}
              onSelect={() => setVisibility("CLIENT")}
            />
          </div>
          {visibility === null ? (
            <p className="mt-2 text-xs text-ink-faint">Choose one before posting.</p>
          ) : null}
        </fieldset>
      ) : null}

      {error ? (
        <p className="mt-3 rounded-lg bg-[#fef2f2] px-3 py-2 text-sm text-[#b91c1c]">{error}</p>
      ) : null}

      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={submit}
          disabled={!canSubmit}
          className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {pending ? "Posting…" : parentId ? "Post reply" : "Post comment"}
        </button>
        {onDone ? (
          <button type="button" onClick={onDone} className="text-sm text-ink-faint hover:text-ink">
            Cancel
          </button>
        ) : null}
      </div>
    </div>
  );
}

function VisibilityOption({
  label,
  hint,
  selected,
  onSelect,
}: {
  label: string;
  hint: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`rounded-lg border px-3 py-2 text-left transition-colors ${
        selected ? "border-ink bg-ink/[0.04]" : "border-rule-strong hover:bg-tint"
      }`}
    >
      <span className="block text-sm font-medium text-ink">{label}</span>
      <span className="block text-xs text-ink-faint">{hint}</span>
    </button>
  );
}
