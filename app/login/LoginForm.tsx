"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (response.ok) {
        const next = searchParams.get("next");
        router.replace(next?.startsWith("/") ? next : "/dashboard");
        return;
      }

      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(
        data?.error === "not_configured"
          ? "No admin account is configured yet. Add ADMIN_EMAIL and ADMIN_PASSWORD_HASH to .env."
          : "That email and password don't match."
      );
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-rule bg-surface p-7 shadow-[0_1px_2px_rgba(20,24,31,0.04)]"
    >
      <label className="block">
        <span className="mb-2 block text-sm font-medium text-ink-soft">Email</span>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          autoComplete="email"
          autoFocus
          className="w-full rounded-lg border border-rule-strong px-3.5 py-2.5 outline-none focus:border-accent focus:ring-2 focus:ring-[color-mix(in_srgb,var(--color-accent)_25%,white)]"
        />
      </label>

      <label className="mt-5 block">
        <span className="mb-2 block text-sm font-medium text-ink-soft">Password</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          autoComplete="current-password"
          className="w-full rounded-lg border border-rule-strong px-3.5 py-2.5 outline-none focus:border-accent focus:ring-2 focus:ring-[color-mix(in_srgb,var(--color-accent)_25%,white)]"
        />
      </label>

      {error ? (
        <p className="mt-5 rounded-lg bg-[#fef2f2] px-4 py-3 text-sm text-[#b91c1c]">{error}</p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="mt-7 w-full rounded-full bg-ink px-6 py-3 font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        {submitting ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
