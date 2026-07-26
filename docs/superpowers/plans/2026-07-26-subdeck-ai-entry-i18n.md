# SubDeck AI Entry and Internationalization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add secure OpenAI-compatible text and voice subscription drafting plus complete Simplified Chinese and English UI switching.

**Architecture:** Store encrypted per-user AI credentials in Supabase, proxy all compatible API calls through authenticated server routes, validate partial AI output into expiring drafts, and prefill the existing subscription form for explicit confirmation. Add a typed two-locale dictionary resolved from profile/cookie and shared by server and client components.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Supabase/Postgres RLS, Web Crypto/Node crypto, Zod, MediaRecorder, OpenAI-compatible HTTP APIs, Node test runner.

## Global Constraints

- AI-generated values never create a subscription without explicit form confirmation.
- API Tokens never return to client-side JavaScript after storage.
- Base URL supports HTTPS and loopback HTTP only in development, with SSRF protections.
- Voice recordings are limited to two minutes and 20 MB.
- Supported locales are exactly `zh-CN` and `en`; URLs do not gain locale prefixes.
- Existing English enum values remain unchanged in the database.
- Manual subscription entry continues to work without AI configuration.

---

### Task 1: Localization foundation and full UI dictionaries

**Files:**
- Create: `src/lib/i18n.ts`
- Create: `src/lib/i18n.test.ts`
- Create: `src/components/locale-provider.tsx`
- Create: `src/components/locale-toggle.tsx`
- Create: `src/actions/locale.ts`
- Modify: `src/app/layout.tsx`
- Modify: `src/types/database.ts`
- Modify: `supabase/schema.sql`
- Modify: all user-facing files under `src/app`, `src/components`, and `src/actions`

**Interfaces:**
- Produces: `Locale = "en" | "zh-CN"`, `resolveLocale()`, `getDictionary(locale)`, `useI18n()`, and `setLocale(formData)`.

- [ ] **Step 1: Write failing locale tests**

Test dictionary key parity, locale normalization, cookie/profile precedence, and English fallback:

```ts
assert.deepEqual(flattenKeys(dictionaries.en), flattenKeys(dictionaries["zh-CN"]));
assert.equal(normalizeLocale("zh-CN"), "zh-CN");
assert.equal(normalizeLocale("zh-TW"), "zh-CN");
assert.equal(normalizeLocale("fr"), "en");
```

- [ ] **Step 2: Run the locale test and verify failure**

Run: `node --import ./scripts/register-ts-loader.mjs --test src/lib/i18n.test.ts`  
Expected: FAIL because `src/lib/i18n.ts` does not exist.

- [ ] **Step 3: Implement typed dictionaries and locale resolution**

Create the complete English dictionary first, declare the Chinese dictionary with `satisfies typeof en`, implement recursive lookup, locale normalization, and cookie/profile resolution. Add `LocaleProvider` and `LocaleToggle`; set `<html lang>` from the resolved locale.

- [ ] **Step 4: Replace all hard-coded user-facing copy**

Route navigation, forms, filters, cards, dialogs, loading/empty/error states, auth, settings, validation redirects, Toasts, metadata, relative dates, categories, cycles, statuses, channels, and payment method labels through the dictionary while preserving persisted enum values.

- [ ] **Step 5: Persist locale**

Add `profiles.locale text not null default 'en' check (locale in ('en','zh-CN'))`, update generated TypeScript types, and implement a server action that writes the `subdeck_locale` cookie and updates the authenticated profile when available.

- [ ] **Step 6: Run tests and type checking**

Run: `pnpm test && pnpm typecheck`  
Expected: locale and existing tests pass with no type errors.

- [ ] **Step 7: Commit**

```bash
git add src supabase/schema.sql
git commit -m "Add English and Chinese localization"
```

### Task 2: AI credentials, encryption, and secure URL validation

**Files:**
- Create: `src/lib/ai-credentials.ts`
- Create: `src/lib/ai-credentials.test.ts`
- Create: `src/lib/ai-url.ts`
- Create: `src/lib/ai-url.test.ts`
- Modify: `src/lib/env.ts`
- Modify: `src/types/database.ts`
- Modify: `supabase/schema.sql`
- Modify: `.env.example`

**Interfaces:**
- Produces: `encryptToken(token, key)`, `decryptToken(payload, key)`, `maskToken(token)`, `validateAiBaseUrl(url, options)`, and `getAiEncryptionKey()`.

- [ ] **Step 1: Write failing encryption and URL tests**

Cover round-trip AES-256-GCM encryption, randomized IVs, tamper rejection, four-character masking, HTTPS acceptance, credentials/query rejection, private IPv4/IPv6 rejection, metadata IP rejection, and development loopback allowance.

- [ ] **Step 2: Run focused tests and verify failure**

Run: `node --import ./scripts/register-ts-loader.mjs --test src/lib/ai-credentials.test.ts src/lib/ai-url.test.ts`  
Expected: FAIL because both modules are absent.

- [ ] **Step 3: Implement credential helpers**

Derive a 32-byte key from base64 `AI_CREDENTIALS_ENCRYPTION_KEY`; use a fresh 12-byte IV, AES-256-GCM ciphertext, and 16-byte auth tag. Never log token values.

- [ ] **Step 4: Implement URL validation**

Normalize trailing slashes, require HTTPS outside development loopback, reject URL credentials/fragments/query strings, resolve hostnames through `node:dns/promises`, classify all returned addresses with `node:net`, and reject private/link-local/multicast/metadata destinations.

- [ ] **Step 5: Extend profile schema**

Add nullable Base URL, ciphertext, IV, tag, parsing model, transcription model, and token suffix fields. Revoke browser access to encrypted columns by moving AI credential reads/writes behind service-role server helpers.

- [ ] **Step 6: Run focused tests**

Run: `pnpm test && pnpm typecheck`  
Expected: all tests pass.

- [ ] **Step 7: Commit**

```bash
git add .env.example src/lib src/types/database.ts supabase/schema.sql
git commit -m "Secure per-user AI credentials"
```

### Task 3: AI Settings UI and server actions

**Files:**
- Create: `src/lib/ai-settings-schema.ts`
- Create: `src/lib/ai-settings-schema.test.ts`
- Create: `src/actions/ai-settings.ts`
- Create: `src/components/ai-settings-form.tsx`
- Modify: `src/app/(app)/settings/page.tsx`
- Modify: `src/lib/data.ts`

**Interfaces:**
- Consumes: Task 1 translations and Task 2 credential helpers.
- Produces: `updateAiSettings(formData)`, `clearAiSettings()`, and sanitized `AiSettingsView`.

- [ ] **Step 1: Write failing schema tests**

Validate required Base URL/model fields, optional update token, and explicit clear intent. Confirm returned view exposes only URL, model names, configured state, and suffix.

- [ ] **Step 2: Run focused test and verify failure**

Run: `node --import ./scripts/register-ts-loader.mjs --test src/lib/ai-settings-schema.test.ts`  
Expected: FAIL because the schema module is absent.

- [ ] **Step 3: Implement settings actions**

Authenticate the user, validate and normalize the URL, encrypt a supplied token, preserve ciphertext when token is empty, and clear every AI field only through the explicit clear action.

- [ ] **Step 4: Implement localized Settings card**

Render Base URL, masked Token placeholder, parsing model, transcription model, Save, Test-ready status, and destructive Clear configuration confirmation. Never place ciphertext in client props.

- [ ] **Step 5: Verify settings**

Run: `pnpm test && pnpm typecheck && pnpm lint`  
Expected: tests and type checking pass; no lint errors.

- [ ] **Step 6: Commit**

```bash
git add src
git commit -m "Add AI provider settings"
```

### Task 4: Subscription draft schema, storage, and compatible AI client

**Files:**
- Create: `src/lib/ai-draft.ts`
- Create: `src/lib/ai-draft.test.ts`
- Create: `src/lib/ai-client.ts`
- Create: `src/lib/ai-client.test.ts`
- Create: `src/lib/ai-config.server.ts`
- Create: `src/app/api/ai/parse-subscription/route.ts`
- Modify: `src/types/database.ts`
- Modify: `supabase/schema.sql`

**Interfaces:**
- Produces: `aiSubscriptionDraftSchema`, `parseSubscriptionText(input, config)`, `classifyAiError(error)`, and owner-scoped draft creation/read/delete helpers.

- [ ] **Step 1: Write failing draft and client tests**

Cover partial drafts, English enum normalization, invalid field removal, relative-date context in prompts, strict JSON extraction, 401/404/429/timeout/error mapping, response-size limit, and secret redaction.

- [ ] **Step 2: Run focused tests and verify failure**

Run: `node --import ./scripts/register-ts-loader.mjs --test src/lib/ai-draft.test.ts src/lib/ai-client.test.ts`  
Expected: FAIL because the modules are absent.

- [ ] **Step 3: Implement the draft contract and HTTP client**

Use Zod for partial validated output. Call `{baseUrl}/chat/completions` with bearer auth, configured model, deterministic locale/time-zone/current-date context, JSON response format, abort timeout, redirect rejection, and bounded body reading.

- [ ] **Step 4: Add expiring draft persistence**

Create `ai_subscription_drafts(id uuid, user_id uuid, draft jsonb, created_at timestamptz, expires_at timestamptz)` with owner-only RLS. Store drafts for 15 minutes, reject expired reads, delete after successful subscription creation, and support sessionStorage in preview mode.

- [ ] **Step 5: Implement parse route**

Authenticate, load and decrypt credentials, revalidate the Base URL at request time, parse input, store the validated draft, and return only the opaque identifier plus a preview-mode draft when no Supabase session exists.

- [ ] **Step 6: Verify**

Run: `pnpm test && pnpm typecheck && pnpm lint`  
Expected: all checks pass with no errors.

- [ ] **Step 7: Commit**

```bash
git add src supabase/schema.sql
git commit -m "Add AI subscription draft parsing"
```

### Task 5: Voice transcription route and recording UI

**Files:**
- Create: `src/lib/audio.ts`
- Create: `src/lib/audio.test.ts`
- Create: `src/app/api/ai/transcribe/route.ts`
- Create: `src/components/use-audio-recorder.ts`
- Modify: `src/lib/ai-client.ts`

**Interfaces:**
- Produces: `validateAudioUpload(file)`, `transcribeAudio(file, config)`, and `useAudioRecorder({ maxDurationMs })`.

- [ ] **Step 1: Write failing audio tests**

Cover accepted webm/mp4/ogg/wav MIME types, 20 MB rejection, empty file rejection, upstream multipart fields, unsupported endpoint mapping, and timeout behavior.

- [ ] **Step 2: Run focused test and verify failure**

Run: `node --import ./scripts/register-ts-loader.mjs --test src/lib/audio.test.ts`  
Expected: FAIL because the module is absent.

- [ ] **Step 3: Implement upload validation and transcription**

Validate before credential use, post multipart data to `{baseUrl}/audio/transcriptions`, enforce timeout/no redirects/bounded JSON response, and return transcript text only.

- [ ] **Step 4: Implement recording hook**

Use `MediaRecorder`, choose a supported MIME type, expose idle/recording/stopped/error state, stop at 120 seconds, release every media track on stop/cancel/unmount, and produce a Blob without persisting audio.

- [ ] **Step 5: Verify**

Run: `pnpm test && pnpm typecheck && pnpm lint`  
Expected: all checks pass.

- [ ] **Step 6: Commit**

```bash
git add src
git commit -m "Add secure voice transcription"
```

### Task 6: Global smart-entry dialog and draft-prefilled form

**Files:**
- Create: `src/components/smart-entry-dialog.tsx`
- Create: `src/components/smart-entry-provider.tsx`
- Create: `src/components/ai-draft-banner.tsx`
- Modify: `src/components/top-nav.tsx`
- Modify: `src/components/app-shell.tsx`
- Modify: `src/app/(app)/subscriptions/new/page.tsx`
- Modify: `src/components/subscription-form.tsx`
- Modify: `src/actions/subscriptions.ts`

**Interfaces:**
- Consumes: parse/transcribe routes, recording hook, localized copy, and stored draft helpers.

- [ ] **Step 1: Add component behavior tests where pure state is extractable**

Test dialog reducer transitions for input, recording, transcribing, transcript review, parsing, and retryable failure. Test draft-to-form default mapping and missing-required-field detection.

- [ ] **Step 2: Run tests and verify failure**

Run: `pnpm test`  
Expected: new reducer/mapping tests fail because implementations are absent.

- [ ] **Step 3: Implement global dialog**

Add desktop/mobile navigation entry, localized text input, microphone controls, editable transcript, abortable requests, progress states, disabled duplicate actions, recoverable errors, and Settings redirect when configuration is missing.

- [ ] **Step 4: Implement draft handoff**

Navigate with an opaque draft ID, load and validate it server-side, prefill the existing form, show the AI review banner, mark missing required fields, and preserve manual editing.

- [ ] **Step 5: Delete consumed drafts**

After successful subscription creation, remove the authenticated draft. Preview mode removes its sessionStorage draft after save.

- [ ] **Step 6: Verify**

Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm build`  
Expected: all checks pass; the known external-logo warning may remain but no errors are allowed.

- [ ] **Step 7: Commit**

```bash
git add src
git commit -m "Add global AI smart subscription entry"
```

### Task 7: Migration, documentation, end-to-end verification, push, and launch

**Files:**
- Modify: `README.md`
- Modify: `.env.example`
- Modify: implementation plan checkboxes

**Interfaces:**
- Consumes: all earlier tasks.
- Produces: a documented, pushed, running application.

- [ ] **Step 1: Document configuration**

Document `AI_CREDENTIALS_ENCRYPTION_KEY`, Supabase migration steps, compatible endpoint requirements, browser microphone requirements, bilingual behavior, and manual fallback.

- [ ] **Step 2: Perform secret and completion audit**

Run searches for hard-coded tokens, untranslated user-facing strings, incomplete plan items, direct browser credential exposure, and accidental generated files.

- [ ] **Step 3: Run the complete gate**

Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm build`  
Expected: zero test/type/lint/build errors.

- [ ] **Step 4: Start production build and smoke test**

Run `pnpm start` on an available local port. Verify `/`, `/login`, `/dashboard`, `/subscriptions`, `/subscriptions/new`, `/calendar`, `/settings`, unauthenticated AI route behavior, locale cookie behavior, and static asset responses. Keep the server running.

- [ ] **Step 5: Commit documentation and plan completion**

```bash
git add README.md .env.example docs/superpowers/plans/2026-07-26-subdeck-ai-entry-i18n.md
git commit -m "Document and verify AI-assisted bilingual release"
```

- [ ] **Step 6: Push**

Run: `git push origin main`  
Expected: remote `main` matches local `HEAD`.

