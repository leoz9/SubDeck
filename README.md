# SubDeck

SubDeck is a personal subscription management web app. It supports manual subscription entry, dashboard spend summaries, billing timelines, settings, and email reminders before renewal dates.

## Features

- Dashboard with monthly/yearly spend (multi-currency, converted with latest rates), due-soon counts, and category breakdown
- Subscriptions list with search, category/status filters, sorting (next billing, name, monthly cost), and a filtered monthly-total summary
- Relative due dates (Today / Tomorrow / in N days / overdue) across the table and dashboard lists
- Billing calendar with a month grid plus this-month/next-month timelines
- Email reminders via Resend on configurable days before each renewal
- Light/dark theme, responsive mobile navigation, accessible forms, and loading/error states throughout
- Local preview mode with demo data when Supabase env vars are not configured

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn-style Radix UI components
- Supabase Auth and Postgres
- Recharts
- date-fns
- Resend
- Vercel Cron
- pnpm

## Setup

Install dependencies:

```bash
pnpm install
```

Create `.env.local` from `.env.example`:

```bash
cp .env.example .env.local
```

Fill in:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
RESEND_FROM_EMAIL=
CRON_SECRET=
```

Run the SQL in `supabase/schema.sql` in Supabase SQL Editor.

Start development:

```bash
pnpm dev
```

## Verification

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

## Cron

Vercel Cron is configured in `vercel.json` to call `/api/cron/reminders` every day at `09:00 UTC`.

Manual check:

```bash
curl -i http://localhost:3000/api/cron/reminders
curl -i -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/reminders
```
