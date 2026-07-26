import { aiSubscriptionDraftSchema, type AiSubscriptionDraft } from "@/lib/ai-draft";
import { validateAudioUpload } from "@/lib/audio";
import type { Locale } from "@/lib/i18n";

export type AiProviderConfig = {
  baseUrl: string;
  token: string;
  parseModel: string;
  transcriptionModel: string;
};

export type ParseSubscriptionInput = {
  text: string;
  locale: Locale;
  timeZone: string;
  currentDate: string;
};

export type AiErrorCode =
  | "not_configured"
  | "unauthorized"
  | "model_missing"
  | "rate_limited"
  | "timeout"
  | "transcription_unsupported"
  | "invalid_response"
  | "upstream_error";

export class AiServiceError extends Error {
  readonly code: AiErrorCode;

  constructor(code: AiErrorCode, message = code) {
    super(message);
    this.name = "AiServiceError";
    this.code = code;
  }
}

function errorForStatus(status: number, transcription = false): AiServiceError {
  if (status === 401 || status === 403) return new AiServiceError("unauthorized");
  if (status === 404) {
    return new AiServiceError(transcription ? "transcription_unsupported" : "model_missing");
  }
  if (status === 429) return new AiServiceError("rate_limited");
  return new AiServiceError("upstream_error");
}

async function boundedJson(response: Response): Promise<unknown> {
  const length = Number(response.headers.get("content-length") ?? 0);
  if (length > 1_000_000) {
    throw new AiServiceError("invalid_response");
  }
  const text = await response.text();
  if (text.length > 1_000_000) {
    throw new AiServiceError("invalid_response");
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new AiServiceError("invalid_response");
  }
}

async function request(
  url: string,
  init: RequestInit,
  fetchImpl: typeof fetch,
  transcription = false
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45_000);
  try {
    const response = await fetchImpl(url, {
      ...init,
      redirect: "error",
      signal: controller.signal
    });
    if (!response.ok) {
      throw errorForStatus(response.status, transcription);
    }
    return await boundedJson(response);
  } catch (error) {
    if (error instanceof AiServiceError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new AiServiceError("timeout");
    }
    throw new AiServiceError("upstream_error");
  } finally {
    clearTimeout(timer);
  }
}

function extractContent(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    throw new AiServiceError("invalid_response");
  }
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || !choices[0] || typeof choices[0] !== "object") {
    throw new AiServiceError("invalid_response");
  }
  const message = (choices[0] as { message?: unknown }).message;
  if (!message || typeof message !== "object") {
    throw new AiServiceError("invalid_response");
  }
  const content = (message as { content?: unknown }).content;
  if (typeof content !== "string") {
    throw new AiServiceError("invalid_response");
  }
  return content;
}

export async function parseSubscriptionText(
  input: ParseSubscriptionInput,
  config: AiProviderConfig,
  fetchImpl: typeof fetch = fetch
): Promise<AiSubscriptionDraft> {
  const system = [
    "Extract one subscription as a JSON object. Return JSON only.",
    `UI locale: ${input.locale}. User timezone: ${input.timeZone}. Current date: ${input.currentDate}.`,
    "Never invent an ambiguous next_billing_date; omit unknown fields.",
    "Use English persisted enum values: billing_cycle free|weekly|monthly|quarterly|yearly;",
    "billing_model free|standard|bundle; status active|paused|cancelled.",
    "Dates use YYYY-MM-DD and currencies use uppercase ISO 4217 codes."
  ].join(" ");
  const payload = await request(
    `${config.baseUrl}/chat/completions`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${config.token}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: config.parseModel,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: input.text }
        ]
      })
    },
    fetchImpl
  );
  try {
    return aiSubscriptionDraftSchema.parse(JSON.parse(extractContent(payload)));
  } catch (error) {
    if (error instanceof AiServiceError) throw error;
    throw new AiServiceError("invalid_response");
  }
}

export async function transcribeAudio(
  file: File,
  config: AiProviderConfig,
  fetchImpl: typeof fetch = fetch
): Promise<string> {
  validateAudioUpload(file);
  const formData = new FormData();
  formData.set("file", file, file.name || "recording.webm");
  formData.set("model", config.transcriptionModel);
  const payload = await request(
    `${config.baseUrl}/audio/transcriptions`,
    {
      method: "POST",
      headers: { authorization: `Bearer ${config.token}` },
      body: formData
    },
    fetchImpl,
    true
  );
  const text = payload && typeof payload === "object" ? (payload as { text?: unknown }).text : null;
  if (typeof text !== "string" || !text.trim()) {
    throw new AiServiceError("invalid_response");
  }
  return text.trim();
}
