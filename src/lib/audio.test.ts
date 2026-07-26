import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateAudioUpload } from "./audio.ts";

describe("audio upload validation", () => {
  it("accepts supported recordings", () => {
    assert.doesNotThrow(() =>
      validateAudioUpload(new File(["voice"], "voice.webm", { type: "audio/webm" }))
    );
  });

  it("rejects empty, unsupported, and oversized files", () => {
    assert.throws(() =>
      validateAudioUpload(new File([], "empty.webm", { type: "audio/webm" }))
    );
    assert.throws(() =>
      validateAudioUpload(new File(["voice"], "voice.txt", { type: "text/plain" }))
    );
    assert.throws(() =>
      validateAudioUpload({
        size: 20 * 1024 * 1024 + 1,
        type: "audio/webm",
        name: "large.webm"
      })
    );
  });
});
