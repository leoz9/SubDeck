"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { aiSubscriptionDraftSchema, type AiSubscriptionDraft } from "@/lib/ai-draft";

type SmartEntryContextValue = {
  /** Whether the global smart-entry dialog is visible. */
  open: boolean;
  /** Opens the dialog from any navigation surface. */
  openSmartEntry: () => void;
  /** Closes the dialog; the dialog itself aborts in-flight work. */
  closeSmartEntry: () => void;
  /** Radix-compatible setter for `onOpenChange`. */
  setOpen: (open: boolean) => void;
};

const SmartEntryContext = createContext<SmartEntryContextValue | null>(null);

/**
 * Owns the open state of the global smart-entry dialog so both the desktop top
 * navigation and the mobile navigation can trigger the same single instance.
 */
export function SmartEntryProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const openSmartEntry = useCallback(() => {
    setOpen(true);
  }, []);
  const closeSmartEntry = useCallback(() => {
    setOpen(false);
  }, []);

  const value = useMemo<SmartEntryContextValue>(
    () => ({ open, openSmartEntry, closeSmartEntry, setOpen }),
    [open, openSmartEntry, closeSmartEntry]
  );

  return <SmartEntryContext.Provider value={value}>{children}</SmartEntryContext.Provider>;
}

export function useSmartEntry(): SmartEntryContextValue {
  const value = useContext(SmartEntryContext);
  if (!value) {
    throw new Error("useSmartEntry must be used inside SmartEntryProvider");
  }
  return value;
}

/**
 * Local preview mode has no authenticated Supabase persistence, so drafts live
 * in session storage with the same 15-minute lifetime as stored drafts.
 */
export const PREVIEW_DRAFT_TTL_MS = 15 * 60_000;

const PREVIEW_DRAFT_PREFIX = "subdeck:ai-draft:";

function previewDraftKey(draftId: string) {
  return `${PREVIEW_DRAFT_PREFIX}${draftId}`;
}

function sessionStore(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

/** Stores a preview-mode draft and returns whether it was persisted. */
export function storePreviewDraft(draftId: string, draft: AiSubscriptionDraft): boolean {
  const store = sessionStore();
  if (!store) return false;
  try {
    store.setItem(
      previewDraftKey(draftId),
      JSON.stringify({ draft, expiresAt: Date.now() + PREVIEW_DRAFT_TTL_MS })
    );
    return true;
  } catch {
    return false;
  }
}

/** Reads a preview-mode draft, rejecting malformed or expired entries. */
export function readPreviewDraft(draftId: string): AiSubscriptionDraft | null {
  const store = sessionStore();
  if (!store) return null;

  let raw: string | null = null;
  try {
    raw = store.getItem(previewDraftKey(draftId));
  } catch {
    return null;
  }
  if (!raw) return null;

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    clearPreviewDraft(draftId);
    return null;
  }

  if (typeof payload !== "object" || payload === null) {
    clearPreviewDraft(draftId);
    return null;
  }

  const { draft, expiresAt } = payload as { draft?: unknown; expiresAt?: unknown };
  if (typeof expiresAt !== "number" || expiresAt <= Date.now()) {
    clearPreviewDraft(draftId);
    return null;
  }

  const parsed = aiSubscriptionDraftSchema.safeParse(draft);
  if (!parsed.success) {
    clearPreviewDraft(draftId);
    return null;
  }

  return parsed.data;
}

/** Removes a consumed or invalid preview-mode draft. */
export function clearPreviewDraft(draftId: string): void {
  const store = sessionStore();
  if (!store) return;
  try {
    store.removeItem(previewDraftKey(draftId));
  } catch {
    // Session storage is unavailable; nothing to clean up.
  }
}
