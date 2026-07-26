import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { initialSmartEntryState, smartEntryReducer } from "./smart-entry-state.ts";

describe("smart entry state", () => {
  it("moves through recording, transcript review, and parsing", () => {
    const recording = smartEntryReducer(initialSmartEntryState, { type: "recording_started" });
    assert.equal(recording.phase, "recording");
    const transcript = smartEntryReducer(recording, {
      type: "transcription_succeeded",
      text: "Netflix monthly"
    });
    assert.equal(transcript.phase, "review");
    assert.equal(transcript.text, "Netflix monthly");
    assert.equal(smartEntryReducer(transcript, { type: "parsing_started" }).phase, "parsing");
  });

  it("preserves text when a request fails", () => {
    const input = { ...initialSmartEntryState, text: "Netflix" };
    const failed = smartEntryReducer(input, { type: "failed", error: "timeout" });
    assert.equal(failed.phase, "error");
    assert.equal(failed.text, "Netflix");
  });
});
