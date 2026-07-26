/**
 * Pure state machine for the global smart-entry dialog.
 *
 * The dialog has six phases that mirror the design document:
 * input, recording, transcribing, review (transcript review), parsing, and error.
 *
 * Invariant: a failure never discards typed text or a transcript, so the user
 * can always retry or keep editing after a recoverable error.
 */

/** Phases that own the editable text buffer. Retry always returns to one of these. */
export type SmartEntryTextPhase = "input" | "review";

export type SmartEntryPhase =
  | SmartEntryTextPhase
  | "recording"
  | "transcribing"
  | "parsing"
  | "error";

export type SmartEntryState = {
  /** Current dialog phase. */
  phase: SmartEntryPhase;
  /** Typed text or edited transcript. Preserved across failures. */
  text: string;
  /** Error code for the current failure, or null. */
  error: string | null;
  /** Phase that `retry` returns to; the phase that holds the preserved text. */
  retryPhase: SmartEntryTextPhase;
};

export type SmartEntryAction =
  | { type: "text_changed"; text: string }
  | { type: "recording_started" }
  | { type: "recording_cancelled" }
  | { type: "transcription_started" }
  | { type: "transcription_succeeded"; text: string }
  | { type: "parsing_started" }
  | { type: "parsing_succeeded" }
  | { type: "failed"; error: string }
  | { type: "retry" }
  | { type: "reset" };

export const initialSmartEntryState: SmartEntryState = {
  phase: "input",
  text: "",
  error: null,
  retryPhase: "input"
};

const busyPhases = new Set<SmartEntryPhase>(["recording", "transcribing", "parsing"]);

export function smartEntryReducer(
  state: SmartEntryState,
  action: SmartEntryAction
): SmartEntryState {
  switch (action.type) {
    case "text_changed": {
      // Text editing is disabled while a recording or request is in flight.
      if (busyPhases.has(state.phase)) return state;
      return {
        ...state,
        phase: state.phase === "error" ? state.retryPhase : state.phase,
        text: action.text,
        error: null
      };
    }
    case "recording_started":
      return { ...state, phase: "recording", error: null };
    case "recording_cancelled":
      return { ...state, phase: state.retryPhase, error: null };
    case "transcription_started":
      return { ...state, phase: "transcribing", error: null };
    case "transcription_succeeded":
      return { phase: "review", text: action.text, error: null, retryPhase: "review" };
    case "parsing_started":
      return { ...state, phase: "parsing", error: null };
    case "parsing_succeeded":
      return initialSmartEntryState;
    case "failed":
      return { ...state, phase: "error", error: action.error };
    case "retry":
      return { ...state, phase: state.retryPhase, error: null };
    case "reset":
      return initialSmartEntryState;
    default:
      return state;
  }
}
