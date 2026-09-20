import type { Comment } from "@prisma/client";
import { prisma } from "./db";

export type CommentView = {
  id: string;
  sectionId: string | null;
  authorType: "OWNER" | "CLIENT";
  authorName: string;
  body: string;
  visibility: "INTERNAL" | "CLIENT";
  createdAt: string;
  resolvedAt: string | null;
  replies: CommentView[];
};

/**
 * Who the comments are being read for.
 *
 * "client" is a hard filter, not a UI preference: internal comments must never
 * reach the client-facing page, and neither must any hint that they exist — no
 * counts, no placeholders. Keeping the filter here, applied at the database
 * query, means a client payload can't accidentally carry one.
 */
export type Audience = "client" | "owner";

function toView(comment: Comment, replies: Comment[]): CommentView {
  return {
    id: comment.id,
    sectionId: comment.sectionId,
    authorType: comment.authorType,
    authorName: comment.authorName,
    body: comment.body,
    visibility: comment.visibility,
    createdAt: comment.createdAt.toISOString(),
    resolvedAt: comment.resolvedAt?.toISOString() ?? null,
    replies: replies.map((reply) => toView(reply, [])),
  };
}

export async function loadThreads(
  proposalId: string,
  audience: Audience
): Promise<CommentView[]> {
  const comments = await prisma.comment.findMany({
    where: {
      proposalId,
      // The client query never even fetches internal rows.
      ...(audience === "client" ? { visibility: "CLIENT" as const } : {}),
    },
    orderBy: { createdAt: "asc" },
  });

  const roots = comments.filter((comment) => comment.parentId === null);
  const repliesByParent = new Map<string, Comment[]>();
  for (const comment of comments) {
    if (!comment.parentId) continue;
    const list = repliesByParent.get(comment.parentId) ?? [];
    list.push(comment);
    repliesByParent.set(comment.parentId, list);
  }

  return roots.map((root) => toView(root, repliesByParent.get(root.id) ?? []));
}

/** Comment counts per section, for the affordance badge. */
export function countsBySection(threads: CommentView[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const thread of threads) {
    if (!thread.sectionId) continue;
    counts[thread.sectionId] =
      (counts[thread.sectionId] ?? 0) + 1 + thread.replies.length;
  }
  return counts;
}

export function unresolvedCount(threads: CommentView[]): number {
  return threads.filter((thread) => thread.resolvedAt === null).length;
}

/** Human name for a section id, for notifications and summaries. */
export function sectionTitleFor(
  sections: { id: string; type: string; heading?: string; headline?: string }[],
  sectionId: string | null
): string {
  const section = sections.find((entry) => entry.id === sectionId);
  if (!section) return "the proposal";
  return section.heading || section.headline || section.type.replace(/_/g, " ");
}
