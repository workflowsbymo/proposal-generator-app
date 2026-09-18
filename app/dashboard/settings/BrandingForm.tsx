"use client";

import { useActionState } from "react";
import { FONT_FAMILIES } from "@/lib/schema/theme";
import { saveBranding, type BrandingFormState } from "./actions";

const FONT_LABELS: Record<(typeof FONT_FAMILIES)[number], string> = {
  inter: "Inter — clean sans",
  lora: "Lora — warm serif",
  playfair: "Playfair Display — editorial serif",
  roboto_slab: "Roboto Slab — sturdy slab",
  system: "System default",
};

type Branding = {
  companyName: string;
  websiteUrl: string;
  senderName: string;
  senderEmail: string;
  logoUrl: string;
  accentColor: string;
  fontFamily: string;
  aboutCompany: string;
  defaultTerms: string;
};

export function BrandingForm({ branding }: { branding: Branding }) {
  const [state, formAction, pending] = useActionState<BrandingFormState, FormData>(
    saveBranding,
    null
  );

  return (
    <form action={formAction} className="space-y-6">
      <Card title="Your company">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Company name">
            <input name="companyName" defaultValue={branding.companyName} className={inputClass} />
          </Field>
          <Field label="Website">
            <input name="websiteUrl" defaultValue={branding.websiteUrl} className={inputClass} />
          </Field>
          <Field label="Your name">
            <input name="senderName" defaultValue={branding.senderName} className={inputClass} />
          </Field>
          <Field label="Your email">
            <input
              name="senderEmail"
              type="email"
              defaultValue={branding.senderEmail}
              className={inputClass}
            />
          </Field>
        </div>
      </Card>

      <Card title="Look and feel">
        <Field label="Logo URL" hint="Shown on the proposal cover. Leave blank to use your company name.">
          <input name="logoUrl" defaultValue={branding.logoUrl} className={inputClass} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Accent colour">
            <div className="flex items-center gap-3">
              <input
                name="accentColor"
                type="color"
                defaultValue={branding.accentColor}
                className="h-11 w-14 cursor-pointer rounded-lg border border-rule-strong bg-surface p-1"
              />
              <span className="text-sm text-ink-faint">
                Used for headings, totals and buttons
              </span>
            </div>
          </Field>

          <Field label="Proposal typeface">
            <select name="fontFamily" defaultValue={branding.fontFamily} className={inputClass}>
              {FONT_FAMILIES.map((font) => (
                <option key={font} value={font}>
                  {FONT_LABELS[font]}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Card>

      <Card title="Background for your proposals">
        <Field
          label="About your company"
          hint="Positioning, track record, real numbers. This is used as source material — it is never invented."
        >
          <textarea
            name="aboutCompany"
            defaultValue={branding.aboutCompany}
            rows={5}
            className={inputClass}
          />
        </Field>

        <Field label="Standard terms" hint="Your usual payment terms, revisions policy, ownership clauses.">
          <textarea
            name="defaultTerms"
            defaultValue={branding.defaultTerms}
            rows={6}
            className={inputClass}
          />
        </Field>
      </Card>

      {state?.error ? (
        <p className="rounded-xl bg-[#fef2f2] px-4 py-3 text-sm text-[#b91c1c]">{state.error}</p>
      ) : null}
      {state?.ok ? (
        <p className="rounded-xl bg-[#f0fdf4] px-4 py-3 text-sm text-[#15803d]">Settings saved.</p>
      ) : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-ink px-7 py-3 font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {pending ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}

const inputClass =
  "w-full rounded-lg border border-rule-strong bg-surface px-3.5 py-2.5 text-ink outline-none transition-colors focus:border-ink";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-rule bg-surface p-6">
      <h2 className="mb-5 font-semibold text-ink">{title}</h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-ink-soft">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-xs text-ink-faint">{hint}</span> : null}
    </label>
  );
}
