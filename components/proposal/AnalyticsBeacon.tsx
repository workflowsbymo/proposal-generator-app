"use client";

import { useEffect } from "react";

type QueuedEvent = {
  type: "page_view" | "section_time" | "heartbeat";
  sessionId: string;
  sectionId?: string;
  sectionType?: string;
  durationMs?: number;
};

const HEARTBEAT_MS = 15_000;
/** Ignore incidental scroll-past; only attribute real reading time. */
const MIN_SECTION_MS = 1_000;

// Survives React's dev-mode double-mount so a single visit logs one page_view.
const pageViewSent = new Set<string>();

function getSessionId(): string {
  const key = "proposal-session-id";
  try {
    const existing = window.sessionStorage.getItem(key);
    if (existing) return existing;
    const created = Math.random().toString(36).slice(2) + Date.now().toString(36);
    window.sessionStorage.setItem(key, created);
    return created;
  } catch {
    // Private mode or blocked storage — fall back to a per-load id.
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}

export function AnalyticsBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const endpoint = `/api/p/${slug}/view`;
    const sessionId = getSessionId();
    const queue: QueuedEvent[] = [];
    // sectionId -> { enteredAt (null when off-screen), accumulatedMs, sectionType }
    const visible = new Map<
      string,
      { enteredAt: number | null; accumulatedMs: number; sectionType: string }
    >();

    function send(events: QueuedEvent[], useBeacon: boolean) {
      if (!events.length) return;
      const body = JSON.stringify({ events });

      if (useBeacon && typeof navigator.sendBeacon === "function") {
        // sendBeacon can't set headers, so the content type rides on the Blob.
        navigator.sendBeacon(endpoint, new Blob([body], { type: "application/json" }));
        return;
      }
      void fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {
        // Analytics must never surface an error to the client reading a proposal.
      });
    }

    const pageViewKey = `${slug}:${sessionId}`;
    if (!pageViewSent.has(pageViewKey)) {
      pageViewSent.add(pageViewKey);
      send([{ type: "page_view", sessionId }], false);
    }

    function settle(sectionId: string, now: number) {
      const entry = visible.get(sectionId);
      if (!entry || entry.enteredAt === null) return;
      entry.accumulatedMs += now - entry.enteredAt;
      entry.enteredAt = null;
    }

    function drainSectionTimes() {
      const now = Date.now();
      for (const [sectionId, entry] of visible) {
        if (entry.enteredAt !== null) {
          entry.accumulatedMs += now - entry.enteredAt;
          entry.enteredAt = now;
        }
        if (entry.accumulatedMs >= MIN_SECTION_MS) {
          queue.push({
            type: "section_time",
            sessionId,
            sectionId,
            sectionType: entry.sectionType,
            durationMs: Math.round(entry.accumulatedMs),
          });
          entry.accumulatedMs = 0;
        }
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const now = Date.now();
        for (const entry of entries) {
          const element = entry.target as HTMLElement;
          const sectionId = element.dataset.sectionId;
          if (!sectionId) continue;

          const record =
            visible.get(sectionId) ??
            {
              enteredAt: null,
              accumulatedMs: 0,
              sectionType: element.dataset.sectionType ?? "unknown",
            };
          visible.set(sectionId, record);

          if (entry.isIntersecting) {
            if (record.enteredAt === null) record.enteredAt = now;
          } else {
            settle(sectionId, now);
          }
        }
      },
      { threshold: 0.5 }
    );

    for (const element of document.querySelectorAll<HTMLElement>("[data-section-id]")) {
      observer.observe(element);
    }

    const heartbeat = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      drainSectionTimes();
      queue.push({ type: "heartbeat", sessionId, durationMs: HEARTBEAT_MS });
      send(queue.splice(0, queue.length), false);
    }, HEARTBEAT_MS);

    function flush() {
      const now = Date.now();
      for (const sectionId of visible.keys()) settle(sectionId, now);
      drainSectionTimes();
      send(queue.splice(0, queue.length), true);
    }

    function onVisibilityChange() {
      if (document.visibilityState === "hidden") {
        flush();
      } else {
        // Restart timing for whatever is on screen now.
        const now = Date.now();
        for (const [, entry] of visible) {
          if (entry.enteredAt !== null) entry.enteredAt = now;
        }
      }
    }

    // pagehide + visibilitychange are the reliable "leaving" hooks; beforeunload
    // is skipped deliberately since it's unreliable on mobile and blocks bfcache.
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", flush);

    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", flush);
      observer.disconnect();
      flush();
    };
  }, [slug]);

  return null;
}
