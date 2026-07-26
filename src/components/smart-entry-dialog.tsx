"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Mic, Settings2, Sparkles, Square, TriangleAlert } from "lucide-react";
import { useI18n } from "@/components/locale-provider";
import {
  storePreviewDraft,
  useSmartEntry
} from "@/components/smart-entry-provider";
import { useAudioRecorder } from "@/components/use-audio-recorder";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { aiSubscriptionDraftSchema } from "@/lib/ai-draft";
import { MAX_RECORDING_MS } from "@/lib/audio";
import type { TranslationKey } from "@/lib/i18n";
import {
  initialSmartEntryState,
  smartEntryReducer,
  type SmartEntryState
} from "@/lib/smart-entry-state";
import { cn } from "@/lib/utils";

/**
 * Maps every server, audio, and recorder error code onto a stable localized
 * message. Unknown codes fall back to the generic message so raw upstream
 * bodies are never surfaced to the user.
 */
const errorMessageKeys: Record<string, TranslationKey> = {
  not_configured: "smart.notConfigured",
  unauthorized: "smart.unauthorized",
  model_missing: "smart.modelMissing",
  rate_limited: "smart.rateLimited",
  timeout: "smart.timeout",
  transcription_unsupported: "smart.transcriptionUnsupported",
  invalid_response: "smart.invalidResponse",
  invalid_request: "smart.genericError",
  upstream_error: "smart.genericError",
  audio_empty: "smart.genericError",
  audio_too_large: "smart.audioTooLarge",
  audio_unsupported: "smart.audioUnsupported",
  microphone_denied: "smart.microphoneDenied",
  recording_failed: "smart.genericError"
};

function errorMessageKey(code: string | null): TranslationKey {
  if (!code) return "smart.genericError";
  return errorMessageKeys[code] ?? "smart.genericError";
}

const audioExtensions: Record<string, string> = {
  "audio/webm": "webm",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/x-wav": "wav"
};

function recordingFileName(mimeType: string) {
  const base = mimeType.split(";")[0]?.trim() ?? "";
  return `recording.${audioExtensions[base] ?? "webm"}`;
}

function formatDuration(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

async function readJsonBody(response: Response): Promise<Record<string, unknown>> {
  try {
    const payload = (await response.json()) as unknown;
    return typeof payload === "object" && payload !== null
      ? (payload as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function newDraftId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function resolveTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

const busyPhases: ReadonlySet<SmartEntryState["phase"]> = new Set([
  "transcribing",
  "parsing"
]);

/**
 * Global two-stage smart-entry dialog: free text or voice, an explicit
 * transcript review, then a parsed draft that is only ever *prefilled* into the
 * subscription form. No subscription is created here.
 */
export function SmartEntryDialog() {
  const { t, locale } = useI18n();
  const { open, setOpen, closeSmartEntry } = useSmartEntry();
  const router = useRouter();
  const [state, dispatch] = useReducer(smartEntryReducer, initialSmartEntryState);
  const recorder = useAudioRecorder({ maxDurationMs: MAX_RECORDING_MS });
  const abortRef = useRef<AbortController | null>(null);

  const { error: recorderError, blob: recordedBlob, reset: resetRecorder, cancel: cancelRecorder } =
    recorder;

  const abortPending = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const runRequest = useCallback(
    async (send: (signal: AbortSignal) => Promise<void>) => {
      abortPending();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        await send(controller.signal);
      } catch (error) {
        if (isAbortError(error) || controller.signal.aborted) return;
        dispatch({ type: "failed", error: "upstream_error" });
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [abortPending]
  );

  const transcribe = useCallback(
    (blob: Blob) => {
      dispatch({ type: "transcription_started" });
      return runRequest(async (signal) => {
        const body = new FormData();
        body.append("file", new File([blob], recordingFileName(blob.type), { type: blob.type }));
        const response = await fetch("/api/ai/transcribe", { method: "POST", body, signal });
        const payload = await readJsonBody(response);
        if (signal.aborted) return;
        if (!response.ok) {
          dispatch({
            type: "failed",
            error: typeof payload.error === "string" ? payload.error : "upstream_error"
          });
          return;
        }
        const text = typeof payload.text === "string" ? payload.text.trim() : "";
        if (!text) {
          dispatch({ type: "failed", error: "invalid_response" });
          return;
        }
        dispatch({ type: "transcription_succeeded", text });
      });
    },
    [runRequest]
  );

  const generate = useCallback(() => {
    const text = state.text.trim();
    if (!text) return;
    dispatch({ type: "parsing_started" });
    return runRequest(async (signal) => {
      const response = await fetch("/api/ai/parse-subscription", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, locale, timeZone: resolveTimeZone() }),
        signal
      });
      const payload = await readJsonBody(response);
      if (signal.aborted) return;
      if (!response.ok) {
        dispatch({
          type: "failed",
          error: typeof payload.error === "string" ? payload.error : "upstream_error"
        });
        return;
      }

      // Preview mode has no server-side draft row, so the route returns the
      // draft itself and the client keeps it in session storage instead.
      let draftId = typeof payload.draftId === "string" ? payload.draftId : null;
      if (!draftId && payload.draft !== undefined) {
        const parsed = aiSubscriptionDraftSchema.safeParse(payload.draft);
        if (parsed.success) {
          const previewId = newDraftId();
          if (storePreviewDraft(previewId, parsed.data)) {
            draftId = previewId;
          }
        }
      }

      if (!draftId) {
        dispatch({ type: "failed", error: "invalid_response" });
        return;
      }

      dispatch({ type: "parsing_succeeded" });
      closeSmartEntry();
      // Only the opaque identifier travels through the URL.
      router.push(`/subscriptions/new?draft=${encodeURIComponent(draftId)}`);
    });
  }, [closeSmartEntry, locale, router, runRequest, state.text]);

  // Surface recorder failures (denied microphone, unsupported browser, oversize
  // audio) through the same recoverable error state as request failures.
  useEffect(() => {
    if (!recorderError) return;
    dispatch({ type: "failed", error: recorderError });
    resetRecorder();
  }, [recorderError, resetRecorder]);

  // A finished recording moves straight to transcription; the transcript is
  // still reviewed by the user before any parsing happens.
  useEffect(() => {
    if (!recordedBlob) return;
    resetRecorder();
    void transcribe(recordedBlob);
  }, [recordedBlob, resetRecorder, transcribe]);

  useEffect(() => () => abortPending(), [abortPending]);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) {
        abortPending();
        cancelRecorder();
        dispatch({ type: "reset" });
      }
      setOpen(next);
    },
    [abortPending, cancelRecorder, setOpen]
  );

  const handleStartRecording = useCallback(() => {
    dispatch({ type: "recording_started" });
    void recorder.start();
  }, [recorder]);

  const handleCancelRecording = useCallback(() => {
    cancelRecorder();
    dispatch({ type: "recording_cancelled" });
  }, [cancelRecorder]);

  const busy = busyPhases.has(state.phase);
  const recording = state.phase === "recording";
  const failed = state.phase === "error";
  const notConfigured = failed && state.error === "not_configured";
  const canGenerate = !busy && !recording && state.text.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-xl gap-5 border-white/60 bg-white/80 backdrop-blur-2xl dark:border-white/10 dark:bg-neutral-950/80">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            {t("smart.title")}
          </DialogTitle>
          <DialogDescription>{t("smart.description")}</DialogDescription>
        </DialogHeader>

        {recording ? (
          <div className="flex items-center gap-3 rounded-3xl border border-white/60 bg-white/60 px-4 py-5 text-sm shadow-sm dark:border-white/10 dark:bg-white/10">
            <span className="size-2.5 animate-pulse rounded-full bg-red-500" aria-hidden />
            <span className="font-medium">{t("smart.recording")}</span>
            <span className="ml-auto tabular-nums text-muted-foreground">
              {formatDuration(recorder.durationMs)} / {formatDuration(recorder.maxDurationMs)}
            </span>
          </div>
        ) : (
          <div className="space-y-2">
            {state.phase === "review" ? (
              <p className="text-xs text-muted-foreground">{t("smart.reviewTranscript")}</p>
            ) : null}
            <Textarea
              aria-label={t("smart.title")}
              value={state.text}
              onChange={(event) => dispatch({ type: "text_changed", text: event.target.value })}
              placeholder={t("smart.placeholder")}
              rows={5}
              disabled={busy}
            />
          </div>
        )}

        {busy ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            {state.phase === "transcribing" ? t("smart.transcribing") : t("smart.parsing")}
          </p>
        ) : null}

        {failed ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-3xl border border-amber-400/50 bg-amber-50/80 px-4 py-3 text-sm text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200"
          >
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            <span className="flex-1">{t(errorMessageKey(state.error))}</span>
            {notConfigured ? (
              <Button asChild size="sm" variant="outline" onClick={closeSmartEntry}>
                <Link href="/settings">
                  <Settings2 className="size-4" />
                  {t("smart.openSettings")}
                </Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => dispatch({ type: "retry" })}>
                {t("common.retry")}
              </Button>
            )}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2">
          {recording ? (
            <>
              <Button variant="ghost" onClick={handleCancelRecording}>
                {t("smart.cancelRecording")}
              </Button>
              <Button onClick={recorder.stop}>
                <Square className="size-4" />
                {t("smart.stop")}
              </Button>
            </>
          ) : (
            <>
              {recorder.isSupported ? (
                <Button
                  variant="outline"
                  size="icon"
                  className="mr-auto"
                  onClick={handleStartRecording}
                  disabled={busy}
                  title={t("smart.record")}
                  aria-label={t("smart.record")}
                >
                  <Mic className="size-4" />
                </Button>
              ) : null}
              <Button variant="ghost" onClick={() => handleOpenChange(false)}>
                {t("common.cancel")}
              </Button>
              <Button onClick={generate} disabled={!canGenerate} className={cn(busy && "opacity-70")}>
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                {t("smart.generate")}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
