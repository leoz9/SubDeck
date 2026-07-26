# SubDeck First Version Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete first version of SubDeck: authenticated subscription CRUD, dashboard analytics, billing timeline, settings, Supabase schema, and cron email reminders.

**Architecture:** Next.js App Router server components load user-scoped Supabase data, server actions mutate data, and focused client components provide forms, filters, charts, theme controls, dialogs, and toasts. Pure billing and aggregation logic lives in `src/lib/` with unit tests.

**Tech Stack:** Next.js, TypeScript, Tailwind CSS, shadcn-style Radix UI components, Supabase Auth/Postgres, Recharts, date-fns, Resend, Vercel Cron, Vitest, pnpm.

---

## File Map

- `package.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`, `tailwind.config.ts`: project tooling.
- `src/app/**`: App Router pages, layouts, and cron route.
- `src/actions/**`: server actions for auth, subscriptions, and settings.
- `src/components/**`: app shell, forms, tables, cards, charts, and UI primitives.
- `src/lib/billing.ts`: monthly/yearly cost and date helpers.
- `src/lib/dashboard.ts`: dashboard aggregation.
- `src/lib/supabase/**`: browser, server, middleware, and admin clients.
- `src/types/database.ts`: Supabase table types and domain aliases.
- `supabase/schema.sql`: tables, RLS, policies, triggers, and helper profile trigger.
- `vercel.json`: daily reminder cron.
- `src/**/*.test.ts`: Vitest coverage for core pure logic.

## Tasks

- [x] Derive and save design spec from pasted brief.
- [x] Scaffold Next.js project with TypeScript, Tailwind, linting, Vitest, and pnpm lockfile.
- [x] Write failing tests for billing calculations and dashboard aggregation.
- [x] Implement billing, date, currency formatting, and dashboard aggregation helpers.
- [x] Create Supabase database types, schema SQL, and client/server/admin helpers.
- [x] Build shadcn-style UI primitives and global app shell with light/dark theme support.
- [x] Implement auth actions, login page, protected middleware, and profile creation behavior.
- [x] Implement subscription validation, CRUD actions, create/edit form, table, filters, and delete confirmation.
- [x] Implement dashboard stats, upcoming renewals, category chart, top expensive list, and empty states.
- [x] Implement billing timeline calendar page.
- [x] Implement settings actions and settings UI.
- [x] Implement Resend email helper, cron reminder route, duplicate logging, and `vercel.json`.
- [x] Add README and `.env.example`.
- [x] Run `npx pnpm typecheck`, `npx pnpm lint`, `npx pnpm test`, and `npx pnpm build`; fix failures.
- [x] Start local dev server and smoke-check key routes.

## Verification Gates

- `npx pnpm test` proves core billing and dashboard calculations.
- `npx pnpm typecheck` proves TypeScript consistency.
- `npx pnpm lint` proves code quality baseline.
- `npx pnpm build` proves the app compiles for production.
- Local smoke test proves `/login`, `/dashboard`, `/subscriptions`, `/subscriptions/new`, `/calendar`, and `/settings` render without runtime crashes.

