# SubDeck

SubDeck is a personal subscription management web app. It supports manual subscription entry, dashboard spend summaries, billing timelines, settings, and email reminders before renewal dates.

## Features

- Dashboard with monthly/yearly spend (multi-currency, converted with latest rates), due-soon counts, and category breakdown
- Subscriptions list with search, category/status filters, sorting (next billing, name, monthly cost), and a filtered monthly-total summary
- Relative due dates (Today / Tomorrow / in N days / overdue) across the table and dashboard lists
- Billing calendar with a month grid plus this-month/next-month timelines
- Email reminders via Resend on configurable days before each renewal
- Smart entry that drafts a subscription from Chinese or English text, or from a voice recording, using your own OpenAI-compatible provider
- Simplified Chinese and English interface with a 中 / EN toggle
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
AI_CREDENTIALS_ENCRYPTION_KEY=
```

`AI_CREDENTIALS_ENCRYPTION_KEY` is the AES-256-GCM key used to encrypt each user's AI API token at rest. It is deployment-only, read by server code exclusively, and never sent to the browser. It must be base64 that decodes to exactly 32 bytes; anything else is rejected at encrypt/decrypt time. Generate one with:

```bash
openssl rand -base64 32
```

It is only needed for AI features. Without it, saving or using AI provider settings fails; everything else works.

Run the SQL in `supabase/schema.sql` in Supabase SQL Editor.

Start development:

```bash
pnpm dev
```

## Database

`supabase/schema.sql` is idempotent. To migrate an existing project, paste the whole file into the Supabase SQL Editor and run it again. It adds:

- `profiles.locale` — `text not null default 'en'` with `check (locale in ('en', 'zh-CN'))`. Existing projects get the column through `alter table ... add column if not exists` and the constraint through a guarded `do $$ ... $$` block, so re-running the file brings an old database to the same shape as a fresh install.
- `ai_provider_settings` — one row per user with the Base URL, the AES-256-GCM ciphertext, IV and auth tag of the API token, the token's last four characters, and the two model names. All columns are `not null`. RLS is enabled with no policies, so the table is unreachable from the browser; only service-role server code reads or writes it.
- `ai_subscription_drafts` — pending AI drafts (`user_id`, `draft jsonb`, `created_at`, `expires_at`), indexed on `(user_id, expires_at)`. RLS scopes select, insert, and delete to `auth.uid() = user_id`, and select additionally requires `expires_at > now()`, so a draft becomes unreadable 15 minutes after it is created. There is no update policy and no automatic cleanup job; expired rows can be deleted at any time.

## AI provider

AI settings are per user and configured in Settings, not through environment variables: Base URL, API Token, parsing model, and transcription model. They require Supabase to be configured and a signed-in account, so AI features are unavailable in local preview mode.

The server appends the OpenAI-compatible paths to the Base URL, so enter the API root (for example `https://api.openai.com/v1`):

- `{baseUrl}/chat/completions` for text parsing
- `{baseUrl}/audio/transcriptions` for voice transcription

Base URL requirements:

- HTTPS is required. Plain HTTP is accepted only when the host resolves to loopback and the server runs with `NODE_ENV=development`.
- Embedded credentials, query strings, and fragments are rejected, as are hosts resolving to private, loopback, link-local, multicast, or cloud-metadata addresses.
- Requests time out after 45 seconds, refuse redirects, and cap the response body at 1 MB.

Providers without a transcription endpoint degrade gracefully: a 404 from `{baseUrl}/audio/transcriptions` is reported as "not supported by this provider" and text entry keeps working.

AI configuration is optional. Manual subscription entry is unchanged and fully functional without it; smart entry simply asks you to configure a provider first. AI output is never written directly to the database as a subscription — it is stored as a short-lived draft that prefills the normal subscription form, and nothing is saved until you review the highlighted fields and submit the form yourself.

## Voice input

Recording in the browser requires:

- A secure context: HTTPS, or `localhost` during development.
- Microphone permission. If it is denied, the app says so and you continue with text entry.
- `MediaRecorder` and `navigator.mediaDevices.getUserMedia`. Where they are missing the recording control stays unavailable and text entry is used instead.

Recording stops automatically at two minutes. Uploads are rejected above 20 MB, and the accepted types are webm, mp4, mpeg, ogg, and wav. Audio is sent to the configured provider for transcription and is not persisted by the app.

## Languages

- Supported locales are exactly `zh-CN` and `en`. URLs never gain a locale prefix.
- The 中 / EN toggle in the top navigation switches immediately.
- The choice is written to the `subdeck_locale` cookie for one year and, for signed-in users, to `profiles.locale`. The profile value wins over the cookie. Any unrecognized value falls back to English, and any `zh-*` value normalizes to `zh-CN`.
- With no cookie and no saved profile locale, the interface starts in English.
- Only interface copy is translated. Subscription names, descriptions, notes, tags, and other user-authored content are never translated, and persisted enum values stay English.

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
