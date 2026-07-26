# SubDeck First Version Design

## Goal

Build SubDeck as a personal subscription management web app. The first complete version supports manual subscription entry, authenticated user data isolation, dashboard spending summaries, billing timelines, user settings, and cron-driven email reminders.

## Scope

SubDeck includes:

- Email/password authentication.
- Protected dashboard and app pages.
- Subscription create, read, update, delete.
- Search, category filter, status filter, and next billing sort.
- Dashboard stats for monthly spend, yearly spend, active subscriptions, due soon, upcoming renewals, category spend, and top expensive subscriptions.
- Timeline-style calendar for the current and next month.
- Settings for default currency, reminder email, reminder enablement, reminder time preference, and dark mode.
- Supabase schema with `subscriptions`, `profiles`, and `reminder_logs`.
- RLS policies so users can only access their own data.
- Resend email reminder service behind `/api/cron/reminders`.
- Vercel Cron configuration.

Out of scope for this version:

- Bank, Alipay, WeChat, or card integrations.
- Automatic bill detection.
- Currency exchange conversion.
- Team collaboration.
- AI analysis.
- Subscription logo auto-matching.
- Data import/export.

## Architecture

Use Next.js App Router with TypeScript and `src/`. Server components load protected data with the Supabase server client. Server actions handle auth, subscription mutations, and settings updates. Client components provide interactive form state, filters, dialogs, theme toggling, toasts, and charts.

Supabase Auth owns identity. The `profiles` table stores per-user app preferences. The `subscriptions` table stores subscription records. The `reminder_logs` table prevents duplicate reminder sends.

The cron route uses a Supabase service-role client because it must scan reminders across users. Regular app pages use user-scoped Supabase clients so RLS remains the primary access control boundary.

## Data Model

`subscriptions` fields:

- `id uuid primary key default gen_random_uuid()`
- `user_id uuid references auth.users(id) on delete cascade`
- `name text not null`
- `description text`
- `category text not null default 'Other'`
- `amount numeric(12, 2) not null`
- `currency text not null default 'CNY'`
- `billing_cycle text not null`, one of `weekly`, `monthly`, `quarterly`, `yearly`
- `next_billing_date date not null`
- `payment_method text`
- `website_url text`
- `cancel_url text`
- `reminder_days int[] not null default array[1, 3, 7]`
- `email_reminder_enabled boolean not null default true`
- `status text not null default 'active'`, one of `active`, `paused`, `cancelled`
- `notes text`
- timestamps

`profiles` fields:

- `id uuid primary key references auth.users(id) on delete cascade`
- `display_name text`
- `default_currency text not null default 'CNY'`
- `reminder_email text`
- `email_reminder_enabled boolean not null default true`
- `reminder_time text not null default '09:00'`
- timestamps

`reminder_logs` fields:

- `id uuid primary key default gen_random_uuid()`
- `user_id uuid references auth.users(id) on delete cascade`
- `subscription_id uuid references public.subscriptions(id) on delete cascade`
- `reminder_date date not null`
- `days_before int not null`
- `channel text not null default 'email'`
- `status text not null default 'sent'`
- `error_message text`
- `unique(subscription_id, reminder_date, days_before, channel)`
- timestamp

## Billing Rules

Monthly cost:

- weekly: `amount * 52 / 12`
- monthly: `amount`
- quarterly: `amount / 3`
- yearly: `amount / 12`

Yearly cost:

- weekly: `amount * 52`
- monthly: `amount * 12`
- quarterly: `amount * 4`
- yearly: `amount`

Dashboard totals are grouped by currency. Different currencies are never combined.

## Routes

- `/` redirects to `/dashboard`.
- `/login` provides email/password sign in and sign up.
- `/dashboard` shows stats, upcoming renewals, category chart, top expensive subscriptions, and a quick add action.
- `/subscriptions` shows the searchable, filterable subscription table with edit and delete actions.
- `/subscriptions/new` shows the create form.
- `/subscriptions/[id]/edit` shows the edit form.
- `/calendar` shows this month and next month billing timelines grouped by date.
- `/settings` shows profile preferences and theme controls.
- `/api/cron/reminders` scans and sends reminders.

## UI Direction

The interface should feel like a polished personal finance utility, not a dense admin system. Use neutral/zinc surfaces, restrained indigo accents, compact stat cards, clean tables, subtle borders and shadows, responsive layouts, and dark mode. Repeated subscriptions use individual cards or table rows. Empty states explain the immediate action without becoming marketing copy.

## Error Handling

Forms validate required fields, numeric amounts, allowed enum values, valid dates, and URL fields before writing. Server actions return user-facing errors for auth failures, validation failures, and database failures. Cron returns `401` for invalid secrets, returns a structured JSON summary on success, records skipped duplicates, and records failed sends in `reminder_logs` with `status = 'failed'`.

## Testing And Verification

The first version is verified by:

- Type checking with `pnpm typecheck`.
- Linting with `pnpm lint`.
- Unit tests for billing and dashboard aggregation with `pnpm test`.
- Production build with `pnpm build`.
- Local runtime smoke test with `pnpm dev` and browser verification of key pages.
- Cron unauthorized check returns `401` without the configured bearer secret.

