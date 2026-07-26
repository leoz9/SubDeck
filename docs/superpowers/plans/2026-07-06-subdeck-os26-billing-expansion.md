# SubDeck OS26 Billing Expansion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add A+B responsive OS 26 UI plus richer subscription modeling for free, standard, and bundle subscriptions with channels, tags, exchange rates, cumulative totals, and expiration warnings.

**Architecture:** Extend the existing `subscriptions` record rather than replacing it. Put all recurring-cost logic in `src/lib/billing.ts`, exchange-rate retrieval in `src/lib/exchange-rates.ts`, and dashboard aggregation in `src/lib/dashboard.ts`. Keep server components responsible for data loading and client components responsible for filters/forms.

**Tech Stack:** Next.js App Router, TypeScript, Tailwind CSS, Supabase Postgres/RLS, date-fns, Frankfurter exchange-rate API, Node test runner.

---

## Files

- Modify `src/types/database.ts` to add billing model, price lines, tags, channel, and expiration types.
- Modify `supabase/schema.sql` to add the new persisted fields with safe defaults.
- Modify `src/lib/constants.ts` to add billing models, channels, and expanded currencies.
- Modify `src/lib/subscription-schema.ts` to parse new form fields.
- Modify `src/lib/billing.ts` and `src/lib/billing.test.ts` for free/bundle/conversion/expiration behavior.
- Create `src/lib/exchange-rates.ts` for Frankfurter fetch and fallback handling.
- Modify `src/lib/dashboard.ts` and `src/lib/dashboard.test.ts` for converted cumulative totals, tags, and expiring soon.
- Modify subscription form/table/card/list components to expose new fields.
- Modify layout/nav/global styles for OS 26 A+B responsive Liquid Glass.
- Modify dashboard/settings pages to pass default currency and exchange rates.

## Tasks

- [x] Write failing billing tests for free plans, bundle price lines, exchange-rate conversion, and expiration.
- [x] Implement the minimal billing model and conversion helpers.
- [x] Write failing dashboard tests for converted totals, tag breakdown, and expiring soon.
- [x] Implement dashboard aggregation updates.
- [x] Update database types and schema.
- [x] Update form parsing and validation for new fields.
- [x] Update subscription create/update actions to persist the new fields.
- [x] Add exchange-rate fetch with daily revalidation and graceful fallback.
- [x] Update Dashboard server data flow to use profile default currency and exchange rates.
- [x] Update subscription form, table, upcoming list, and cards to show model/channel/tags/expiration.
- [x] Apply OS 26 A+B responsive styles to app shell, sidebar, mobile nav, top nav, cards, tables, and page backgrounds.
- [x] Run `pnpm test`, `pnpm typecheck`, `pnpm lint`, and `pnpm build`.
- [x] Sync to `/tmp/SubDeck-verify`, restart local dev server, and smoke test the main routes. (Smoke tested in place with `next start` on the production build — all 7 routes 200, cron 401 without auth; the `/tmp` sync was unnecessary.)
