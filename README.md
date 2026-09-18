# Proposal platform

An AI proposal platform: describe a client and project, get a complete professional proposal,
share it as a link, and track what the client does with it — views, section-by-section attention,
signature, and payment.

## The journey

```
Login → Dashboard → New proposal → Client & project details → AI writes it
      → Edit → Preview → Share link → Client reads → Comments → Approve → Sign → Pay → Track
```

## Setup

```bash
npm install
```

Copy `.env.example` to `.env` and fill in:

| Variable | What it's for |
|---|---|
| `DATABASE_URL` | Postgres connection string (Supabase → Project Settings → Database → Connection string → URI) |
| `AUTH_SECRET` | Session signing key — `npm run generate-secret` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD_HASH` | Your dashboard login — `npm run hash-password -- "your-password"` |
| `ANTHROPIC_API_KEY` | Proposal generation |
| `NEXT_PUBLIC_APP_URL` | Base URL used in shareable links |
| `STRIPE_*` | Payments |

Then create the database tables and start:

```bash
npm run db:migrate      # first run: creates the tables
npm run dev
```

Sign in at http://localhost:3000/login

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build and serve |
| `npm run typecheck` | TypeScript check |
| `npm run db:migrate` | Apply schema changes |
| `npm run db:studio` | Browse the database |
| `npm run validate-content -- file.json` | Check a proposal JSON against the schema |
| `npm run create-proposal -- file.json` | Create a proposal from JSON (power-user path) |
| `npm run hash-password -- "pw"` | Hash a dashboard password |
| `npm run generate-secret` | Generate `AUTH_SECRET` |

## Payments

Payment is collected **after** signing — a signature is what makes the deal final, not payment.

Once a proposal is Accepted, the `payment` section's schedule is materialised into a `Payment`
ledger (one row per schedule line, keyed by `[proposalId, scheduleId]` so it can't double-create).
Lines with a fixed `amount` bill that amount; lines with `percentOfTotal` are resolved against the
accepted pricing total. Each line gets its own Stripe Checkout session.

Two paths keep the ledger correct, and both are idempotent:

- the **webhook** at `/api/webhooks/stripe` (authoritative, and the only path if the client closes the tab)
- the client's **return trip** from Checkout, which settles that session before rendering, so a
  returning client sees "Paid" without waiting for the webhook

### Local webhook testing

Stripe can't reach `localhost`, so forward events with the Stripe CLI:

```bash
winget install Stripe.StripeCLI     # once
stripe login
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

`stripe listen` prints a secret like `whsec_...`. Put it in `.env` as `STRIPE_WEBHOOK_SECRET` and
restart the dev server. The secret changes each time you start a fresh `listen` session.

Test cards (any future expiry, any CVC): `4242 4242 4242 4242` succeeds,
`4000 0000 0000 0002` is declined, `4000 0025 0000 3155` requires 3-D Secure authentication.

## How a proposal is stored

A proposal is an ordered list of typed **sections** plus a **theme**, stored as JSON and validated
by Zod (`lib/schema/`). That's what makes editing, reordering, AI rewriting, and version history
possible without schema changes. Thirteen section types cover the full professional outline:

`cover` · `rich_text` · `feature_grid` · `scope_of_work` · `deliverables` · `timeline` · `team` ·
`case_studies` · `testimonials` · `pricing_table` · `terms` · `signature_block` · `payment`

Narrative slots (Executive Summary, Understanding the Problem, Our Approach, Agreement, Next Steps)
all render through `rich_text` — the heading carries the meaning.

**Money is always integer minor units.** `480000` is $4,800.00. This avoids rounding drift once
discounts and tax compound.

## Architecture

| Path | What lives there |
|---|---|
| `app/p/[slug]/` | The public client-facing proposal page |
| `app/dashboard/` | Authenticated dashboard |
| `app/api/p/[slug]/` | **Public** endpoints: view tracking, sign, decline |
| `app/api/` (everything else) | Admin-only, gated by `proxy.ts` |
| `components/sections/` | One renderer per section type |
| `lib/schema/` | The Zod contracts |
| `lib/ai/` | Proposal generation |

`proxy.ts` gates `/dashboard/*` and `/api/*`, with `/api/p/*` and the login route deliberately
public — clients sign without an account. It verifies the session JWT only and never touches the
database, since it runs on the Edge runtime.

## Analytics

The client page reports `page_view`, per-section visible time (`IntersectionObserver` at 50%), and
a heartbeat, batched and flushed with `sendBeacon` on `visibilitychange`/`pagehide`. That's what
produces "spent 47s on Pricing, viewed it 4 times".

Opening a proposal with `?preview=1` while signed in skips tracking, so checking your own work
doesn't look like client interest.

## A note on signatures

The signature record captures typed name, typed email, the drawn signature, a timestamp, the IP,
the user agent, the exact consent text shown, and a SHA-256 hash of the content signed — so a later
edit can't silently change what was agreed to.

This is a defensible *intent-to-accept* record for freelance and small-business use. It is **not** a
compliance-grade e-signature product: there's no identity verification (anyone with the link can
type any name), no certificate-based signing, and no tamper-sealed audit log of the kind DocuSign
maintains for ESIGN/UETA/eIDAS certification.
