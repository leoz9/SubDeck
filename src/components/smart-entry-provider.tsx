"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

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
