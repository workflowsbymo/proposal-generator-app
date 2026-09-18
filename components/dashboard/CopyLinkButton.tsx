"use client";

import { useState } from "react";

export function CopyLinkButton({
  url,
  label = "Copy link",
  className,
}: {
  url: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard can be blocked; the link is still visible on the detail page.
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={
        className ??
        "text-sm font-medium text-ink-faint transition-colors hover:text-ink"
      }
    >
      {copied ? "Copied" : label}
    </button>
  );
}
