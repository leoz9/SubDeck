"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_AUDIO_BYTES, MAX_RECORDING_MS } from "@/lib/audio";

export type AudioRecorderStatus = "idle" | "recording" | "stopped" | "error";

/**
 * Error codes map to translation keys:
 * - `microphone_denied` -> `smart.microphoneDenied`
 * - `audio_unsupported` -> `smart.audioUnsupported`
 * - `audio_too_large`   -> `smart.audioTooLarge`
 * - `recording_failed`  -> `smart.genericError`
 */
export type AudioRecorderErrorCode =
  | "microphone_denied"
  | "audio_unsupported"
  | "audio_too_large"
  | "recording_failed";

export type AudioRecorder = {
  status: AudioRecorderStatus;
  isSupported: boolean;
  isRecording: boolean;
  durationMs: number;
  maxDurationMs: number;
  blob: Blob | null;
  mimeType: string | null;
  error: AudioRecorderErrorCode | null;
  start: () => Promise<void>;
  stop: () => void;
  cancel: () => void;
  reset: () => void;
};

const MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
  "audio/wav"
];

const TICK_MS = 200;

function detectSupport(): boolean {
  if (typeof window === "undefined") return false;
  if (typeof MediaRecorder === "undefined") return false;
  if (typeof navigator === "undefined") return false;
  return typeof navigator.mediaDevices?.getUserMedia === "function";
}

function pickMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  if (typeof MediaRecorder.isTypeSupported !== "function") return null;
  for (const candidate of MIME_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(candidate)) return candidate;
  }
  return null;
}

function isDeniedError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return error.name === "NotAllowedError" || error.name === "SecurityError";
}

type RecordingOutcome = "complete" | "cancelled" | "failed";

export function useAudioRecorder({
  maxDurationMs
}: { maxDurationMs?: number } = {}): AudioRecorder {
  const limitMs = maxDurationMs && maxDurationMs > 0 ? maxDurationMs : MAX_RECORDING_MS;

  const [isSupported, setIsSupported] = useState(false);
  const [status, setStatus] = useState<AudioRecorderStatus>("idle");
  const [durationMs, setDurationMs] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [error, setError] = useState<AudioRecorderErrorCode | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const limitRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedAtRef = useRef(0);
  const outcomeRef = useRef<RecordingOutcome>("complete");
  const mountedRef = useRef(true);

  // Detected after mount so server and client render the same initial markup.
  useEffect(() => {
    setIsSupported(detectSupport());
  }, []);

  const clearTimers = useCallback(() => {
    if (tickRef.current !== null) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
    if (limitRef.current !== null) {
      clearTimeout(limitRef.current);
      limitRef.current = null;
    }
  }, []);

  const releaseStream = useCallback(() => {
    const stream = streamRef.current;
    streamRef.current = null;
    if (stream) {
      stream.getTracks().forEach((track) => {
        track.stop();
      });
    }
  }, []);

  const stopRecorder = useCallback((outcome: RecordingOutcome) => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return false;
    outcomeRef.current = outcome;
    try {
      recorder.stop();
    } catch {
      // The recorder already ended; the stop handler still tears everything down.
    }
    return true;
  }, []);

  const start = useCallback(async () => {
    if (recorderRef.current) return;
    if (!detectSupport()) {
      setIsSupported(false);
      setStatus("error");
      setError("audio_unsupported");
      return;
    }

    setError(null);
    setBlob(null);
    setDurationMs(0);
    chunksRef.current = [];
    outcomeRef.current = "complete";

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (cause) {
      if (mountedRef.current) {
        setStatus("error");
        setError(isDeniedError(cause) ? "microphone_denied" : "audio_unsupported");
      }
      return;
    }

    if (!mountedRef.current || recorderRef.current) {
      stream.getTracks().forEach((track) => {
        track.stop();
      });
      return;
    }

    streamRef.current = stream;
    const preferredType = pickMimeType();

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(
        stream,
        preferredType ? { mimeType: preferredType } : undefined
      );
    } catch {
      releaseStream();
      setStatus("error");
      setError("audio_unsupported");
      return;
    }

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onerror = () => {
      stopRecorder("failed");
    };

    recorder.onstop = () => {
      const outcome = outcomeRef.current;
      outcomeRef.current = "complete";
      const chunks = chunksRef.current;
      chunksRef.current = [];
      recorderRef.current = null;
      clearTimers();
      releaseStream();
      if (!mountedRef.current) return;

      if (outcome === "cancelled") {
        setDurationMs(0);
        setBlob(null);
        setStatus("idle");
        return;
      }
      if (outcome === "failed") {
        setBlob(null);
        setStatus("error");
        setError("recording_failed");
        return;
      }

      const type = recorder.mimeType || preferredType || "audio/webm";
      const output = new Blob(chunks, { type });
      if (output.size === 0) {
        setBlob(null);
        setStatus("error");
        setError("recording_failed");
        return;
      }
      if (output.size > MAX_AUDIO_BYTES) {
        setBlob(null);
        setStatus("error");
        setError("audio_too_large");
        return;
      }
      setBlob(output);
      setMimeType(type);
      setStatus("stopped");
    };

    recorderRef.current = recorder;
    try {
      recorder.start();
    } catch {
      recorderRef.current = null;
      releaseStream();
      setStatus("error");
      setError("audio_unsupported");
      return;
    }

    startedAtRef.current = Date.now();
    setMimeType(recorder.mimeType || preferredType);
    setStatus("recording");
    setIsSupported(true);

    tickRef.current = setInterval(() => {
      const elapsed = Date.now() - startedAtRef.current;
      setDurationMs(elapsed < limitMs ? elapsed : limitMs);
    }, TICK_MS);

    limitRef.current = setTimeout(() => {
      setDurationMs(limitMs);
      stopRecorder("complete");
    }, limitMs);
  }, [clearTimers, limitMs, releaseStream, stopRecorder]);

  const stop = useCallback(() => {
    if (!recorderRef.current) return;
    setDurationMs(Math.min(Date.now() - startedAtRef.current, limitMs));
    stopRecorder("complete");
  }, [limitMs, stopRecorder]);

  const cancel = useCallback(() => {
    if (!stopRecorder("cancelled")) {
      clearTimers();
      releaseStream();
      setDurationMs(0);
      setBlob(null);
      setError(null);
      setStatus("idle");
    }
  }, [clearTimers, releaseStream, stopRecorder]);

  const reset = useCallback(() => {
    stopRecorder("cancelled");
    clearTimers();
    releaseStream();
    setDurationMs(0);
    setBlob(null);
    setError(null);
    setStatus("idle");
  }, [clearTimers, releaseStream, stopRecorder]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const recorder = recorderRef.current;
      recorderRef.current = null;
      chunksRef.current = [];
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // Ignore teardown failures; tracks are released below regardless.
        }
      }
      if (tickRef.current !== null) clearInterval(tickRef.current);
      if (limitRef.current !== null) clearTimeout(limitRef.current);
      tickRef.current = null;
      limitRef.current = null;
      const stream = streamRef.current;
      streamRef.current = null;
      if (stream) {
        stream.getTracks().forEach((track) => {
          track.stop();
        });
      }
    };
  }, []);

  return {
    status,
    isSupported,
    isRecording: status === "recording",
    durationMs,
    maxDurationMs: limitMs,
    blob,
    mimeType,
    error,
    start,
    stop,
    cancel,
    reset
  };
}
