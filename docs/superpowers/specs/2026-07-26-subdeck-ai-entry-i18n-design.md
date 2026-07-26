# SubDeck AI Entry and Internationalization Design

**Date:** 2026-07-26  
**Status:** Approved for implementation planning

## Goal

Make subscription entry faster by accepting typed or spoken natural language, converting it into a validated subscription draft, and letting the user confirm the existing form before saving. Add complete Simplified Chinese and English UI support across the application.

## Scope

This release includes:

- An OpenAI API-compatible configuration per user.
- Typed natural-language subscription parsing.
- Browser audio recording and speech transcription.
- A global smart-entry dialog.
- Draft review through the existing subscription form.
- Simplified Chinese and English interface localization.
- Secure credential storage, upstream error handling, and test coverage.

This release does not include:

- Automatic subscription creation without user confirmation.
- Natural-language editing or deletion of existing subscriptions.
- A general-purpose AI assistant or conversational history.
- Automatic translation of user-entered subscription content.
- Locale prefixes in application URLs.

## Product Decisions

- The AI provider uses the OpenAI API-compatible HTTP format.
- Users can configure a custom Base URL and API Token.
- Parsing and transcription model identifiers are configured independently.
- AI credentials are stored per authenticated user.
- The smart-entry UI is a global dialog opened from the top navigation.
- Voice processing uses a two-stage server flow: transcription followed by structured parsing.
- The application supports `zh-CN` and `en`.

## Architecture

### AI configuration

The Settings page adds:

- Base URL
- API Token
- Parsing model
- Transcription model

The API Token is encrypted on the server with AES-256-GCM before it is stored in Supabase. The encryption key is supplied through the deployment-only `AI_CREDENTIALS_ENCRYPTION_KEY` environment variable. The browser never receives the complete stored token. Settings responses expose only whether a token exists and its final four characters.

Submitting an empty token field keeps the existing token. A separate, explicit action clears the stored AI configuration.

The profile data model gains a `locale` column.

AI credentials live in a dedicated `ai_provider_settings` table keyed by `user_id`, not in columns on `profiles`:

- `base_url`
- `token_ciphertext`
- `token_iv`
- `token_auth_tag`
- `token_suffix`
- `parse_model`
- `transcription_model`

**Amended during implementation (2026-07-26).** The original design placed these on `profiles`. A separate table is used instead because `profiles` must stay readable by the browser through ordinary RLS select policies, and any such policy would also expose the ciphertext columns. `ai_provider_settings` has row-level security enabled with **no policies at all**, so it is deny-all to browser clients and reachable only through the service-role server client. Server actions or protected server routes perform all credential access.

### Server endpoints

Two authenticated endpoints isolate upstream AI calls:

#### `POST /api/ai/transcribe`

- Accepts browser-recorded audio as multipart form data.
- Enforces supported content types, a 20 MB maximum size, and a two-minute client recording limit.
- Calls `{baseUrl}/audio/transcriptions` with the configured transcription model.
- Returns the transcription text only.

#### `POST /api/ai/parse-subscription`

- Accepts text, active locale, user time zone, and the current date.
- Calls `{baseUrl}/chat/completions` with the configured parsing model.
- Requests a strict JSON subscription draft.
- Validates and normalizes the response before returning it.

Text entry calls only the parsing endpoint. Voice entry calls transcription first, displays editable transcript text, and calls parsing only after the user proceeds.

### Security boundaries

- API Tokens never reach client-side JavaScript after storage.
- Logs never include tokens, authorization headers, complete upstream responses, or recorded audio.
- Base URLs must use HTTPS, except an explicitly allowed loopback URL in local development.
- URL validation resolves hostnames and rejects loopback, private, link-local, multicast, and cloud metadata destinations to mitigate SSRF.
- Redirects from upstream AI endpoints are rejected or revalidated before following.
- Requests use bounded timeouts and response-size limits.
- Authentication and ownership checks happen before credentials are decrypted.
- AI output is treated as untrusted input and never writes directly to the subscriptions table.

## Subscription Draft Contract

The AI-specific draft schema is separate from the final form schema. It accepts partial values because natural-language input may omit fields.

Potential draft fields include:

- `name`
- `description`
- `category`
- `amount`
- `currency`
- `billing_cycle`
- `billing_model`
- `subscription_channel`
- `tags`
- `expires_at`
- `price_lines`
- `next_billing_date`
- `payment_method`
- `website_url`
- `cancel_url`
- `reminder_days`
- `email_reminder_enabled`
- `status`
- `notes`

Fixed enum values use the existing database values in English, regardless of UI locale. Amounts must be non-negative, currencies must be normalized to supported three-letter codes, and dates must use `YYYY-MM-DD`.

The parser may apply safe product defaults such as active status and standard reminders. It must not invent a required billing date when the input is ambiguous. Uncertain or missing required values remain empty and are highlighted for user attention.

Relative dates are resolved on the server using the supplied user time zone and current date. The server prompt includes these values so expressions such as “next Friday” or “下周一” have a deterministic reference point.

## Smart Entry Experience

### Entry point

The top navigation adds a smart-entry button:

- Desktop: icon plus localized “Smart Add” label.
- Mobile: icon button with localized accessible label.

If AI is not configured, the button directs the user to the AI section of Settings with a clear explanation.

### Dialog states

The global dialog supports:

1. **Input:** A multiline natural-language field and a voice-record button.
2. **Recording:** Duration, stop, cancel, and microphone status.
3. **Transcribing:** Progress state with duplicate actions disabled.
4. **Transcript review:** Editable transcript before parsing.
5. **Parsing:** Progress state with duplicate actions disabled.
6. **Failure:** Specific recoverable error with retry or Settings navigation.

Example inputs:

- “我订了 Netflix，每月 15.49 美元，8 月 12 日续费，用 Visa。”
- “Add ChatGPT Plus, $20 monthly, renews next Friday.”

### Draft confirmation

After successful parsing, the application validates the draft and stores it in an `ai_subscription_drafts` table with the authenticated user ID, JSON draft, creation time, and expiry time. Row-level security restricts each row to its owner. The application then navigates to the existing new-subscription page with the opaque draft identifier; the full draft is not placed in the URL.

The form is prefilled from the validated draft and displays a localized banner explaining that the values were generated by AI and must be reviewed. Missing or uncertain required fields receive visible emphasis.

Saving continues through the existing subscription creation action and final schema. The user must explicitly press the localized Add Subscription button.

Drafts expire after 15 minutes and are deleted after successful subscription creation. Expired rows are rejected on read and removed by periodic cleanup.

**Amended during implementation (2026-07-26).** The original design gave local preview mode a session-storage draft with the same lifetime. That is not reachable: AI credentials are stored per authenticated user, so preview mode — which has no Supabase session — has no credential source and cannot parse anything in the first place. Supplying one through environment variables would contradict the per-user credential boundary above. Preview mode therefore has no AI features at all; the smart-entry dialog reports that AI is not configured and links to Settings. Manual entry is unaffected.

## Internationalization

### Locale behavior

Supported locales:

- `zh-CN`
- `en`

On first visit, the application selects `zh-CN` when the browser prefers Chinese and otherwise uses `en`. The top navigation provides an immediate `中 / EN` switch.

Authenticated users persist the selection in `profiles.locale`. A locale cookie supplies the server-rendering preference and supports local preview mode. When both exist, the authenticated profile preference is authoritative.

**Amended during implementation (2026-07-26).** The original design also had the profile preference refresh the cookie. Next.js forbids writing cookies during server rendering, so the cookie is written only by the `setLocale` server action. Authority is instead enforced by resolving the locale in one place: `getLocale()` reads profile, then cookie, then `Accept-Language`, and the root layout uses it for both `<html lang>` and the client provider, so a stale cookie can never contradict the rendered content. `getLocale()` is request-cached, so the auth and profile lookup happens once per request no matter how many components ask for a translation.

The application does not add locale prefixes to URLs.

### Translation structure

A typed translation dictionary contains:

- Navigation and page titles
- Buttons and dialog labels
- Form labels, hints, and placeholders
- Validation messages
- Empty and loading states
- Toasts and error messages
- AI configuration and smart-entry copy
- Accessibility labels

Server components resolve the locale from the profile or cookie and pass it through a lightweight i18n provider. Client components use the same typed translation keys. Missing keys fall back to English during development and are detected by tests.

Dates and numbers use the matching locale through `Intl` and date-fns locale data. Currency values preserve their existing currency semantics.

User-authored names, tags, descriptions, and notes remain unchanged. AI prompts follow the active UI language for explanations while accepting Chinese, English, or mixed-language input.

The root HTML `lang` attribute follows the resolved locale.

## Error Handling

User-facing errors distinguish:

- AI configuration missing
- Invalid or expired Token
- Unknown model
- Unsupported transcription endpoint
- Upstream rate limit
- Upstream timeout or network failure
- Invalid AI response
- Microphone permission denied
- Unsupported browser recording
- Audio too large or too long

Errors contain a stable localized message and optional request ID. Raw upstream bodies are not shown. Retriable failures preserve the typed text or transcript.

If voice is unavailable, text entry remains fully functional.

## Testing

### Unit tests

- AES-256-GCM encryption, decryption, randomized IVs, and masked display.
- Base URL parsing, DNS/IP classification, redirect checks, and SSRF rejection.
- AI draft schema normalization and invalid-field removal.
- Relative date context and ambiguity behavior.
- Translation key parity between Chinese and English.
- Locale resolution precedence for profile, cookie, and browser preference.
- Upstream error classification and secret redaction.

### Route and integration tests

- Authentication and ownership enforcement.
- Audio content type and size limits.
- Transcription success and unsupported-endpoint behavior.
- Chinese, English, and mixed-language parsing through mocked compatible endpoints.
- Draft ownership, expiry, and handoff to the form.
- Token update, token preservation, and explicit credential clearing.

### Component and flow tests

- Global dialog states and duplicate-submit prevention.
- Microphone denial with text fallback.
- Transcript editing before parsing.
- Draft prefill and missing-field emphasis.
- Immediate locale switching and persistence.
- Localized validation, Toast, and accessibility text.

### Release verification

- Unit and integration test suites.
- TypeScript type checking.
- ESLint.
- Production build.
- Desktop and mobile smoke tests for Chinese and English typed entry.
- Desktop and mobile smoke tests for voice entry where browser recording is supported.
- Confirmation that no secret appears in browser payloads, logs, or generated URLs.

## Migration and Compatibility

The database migration adds nullable AI configuration fields, a locale with a safe default, and the owner-scoped `ai_subscription_drafts` table. Existing subscriptions and profiles remain valid.

The application continues to work when AI is not configured. Manual subscription entry remains available and unchanged apart from localization.

The compatible API integration uses standard OpenAI-style endpoints but treats provider-specific capability gaps as expected configuration errors. No provider-specific SDK is required for the first version; bounded server-side HTTP requests keep Base URL support predictable.

## Success Criteria

- A user can configure an OpenAI-compatible URL, Token, parsing model, and transcription model without exposing the Token to the browser.
- A user can type Chinese, English, or mixed-language subscription text and receive a validated, editable draft.
- A user can record speech, review its transcript, and generate the same kind of draft when the provider supports transcription.
- No AI-generated subscription is saved without explicit form confirmation.
- Every user-facing application string is available in Simplified Chinese and English.
- Locale selection persists correctly for authenticated and preview users.
- Manual entry continues to work without AI configuration.
