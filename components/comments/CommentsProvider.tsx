"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Audience, CommentView } from "@/lib/comments";

type PostInput = {
  sectionId: string;
  body: string;
  parentId?: string;
  /** Owner only — the client endpoint forces CLIENT regardless. */
  visibility?: "INTERNAL" | "CLIENT";
  /** Client only — the owner's name comes from branding. */
  authorName?: string;
  authorEmail?: string;
};

type CommentsContextValue = {
  audience: Audience;
  threads: CommentView[];
  openSectionId: string | null;
  setOpenSectionId: (sectionId: string | null) => void;
  post: (input: PostInput) => Promise<{ ok: boolean; error?: string }>;
  setResolved: (commentId: string, resolved: boolean) => Promise<void>;
  /** Remembers the client's name between comments on the same visit. */
  rememberedName: string;
  setRememberedName: (name: string) => void;
};

const CommentsContext = createContext<CommentsContextValue | null>(null);

/** Refresh cadence while a thread is open. The database is remote and slow, so
 *  this stays deliberately gentle rather than near-real-time. */
const POLL_MS = 25_000;

export function CommentsProvider({
  audience,
  endpoint,
  initialThreads,
  children,
}: {
  audience: Audience;
  /** Base URL: /api/p/<slug>/comments or /api/proposals/<id>/comments */
  endpoint: string;
  initialThreads: CommentView[];
  children: React.ReactNode;
}) {
  const [threads, setThreads] = useState<CommentView[]>(initialThreads);
  const [openSectionId, setOpenSectionId] = useState<string | null>(null);
  const [rememberedName, setRememberedName] = useState("");
  const openRef = useRef<string | null>(null);
  openRef.current = openSectionId;

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as { threads?: CommentView[] };
      if (data.threads) setThreads(data.threads);
    } catch {
      // A failed refresh just leaves the last known threads on screen.
    }
  }, [endpoint]);

  // Only poll while a thread is open and the tab is visible.
  useEffect(() => {
    if (!openSectionId) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && openRef.current) void refresh();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [openSectionId, refresh]);

  const post = useCallback(
    async (input: PostInput) => {
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await response.json().catch(() => null)) as
          | { threads?: CommentView[]; detail?: string }
          | null;

        if (!response.ok) {
          return { ok: false, error: data?.detail ?? "Couldn't post that comment." };
        }
        // The endpoint returns the fresh thread list, so no second round trip.
        if (data?.threads) setThreads(data.threads);
        return { ok: true };
      } catch {
        return { ok: false, error: "Couldn't reach the server. Please try again." };
      }
    },
    [endpoint]
  );

  const setResolved = useCallback(
    async (commentId: string, resolved: boolean) => {
      try {
        const response = await fetch(`${endpoint}/${commentId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resolved }),
        });
        const data = (await response.json().catch(() => null)) as
          | { threads?: CommentView[] }
          | null;
        if (data?.threads) setThreads(data.threads);
      } catch {
        // Leave the current state; the next refresh corrects it.
      }
    },
    [endpoint]
  );

  return (
    <CommentsContext.Provider
      value={{
        audience,
        threads,
        openSectionId,
        setOpenSectionId,
        post,
        setResolved,
        rememberedName,
        setRememberedName,
      }}
    >
      {children}
    </CommentsContext.Provider>
  );
}

/** Null outside a provider, so sections render fine where comments are off. */
export function useComments(): CommentsContextValue | null {
  return useContext(CommentsContext);
}
