import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { aiSettingsSchema, sanitizeAiSettings } from "./ai-settings-schema.ts";

describe("AI settings schema", () => {
  it("requires URL and both model names", () => {
    assert.equal(
      aiSettingsSchema.safeParse({
        base_url: "https://api.openai.com/v1",
        api_token: "sk-test",
        parse_model: "gpt-model",
        transcription_model: "audio-model"
      }).success,
      true
    );
    assert.equal(aiSettingsSchema.safeParse({ base_url: "" }).success, false);
  });

  it("sanitizes stored settings without ciphertext", () => {
    assert.deepEqual(
      sanitizeAiSettings({
        base_url: "https://api.example.com/v1",
        token_suffix: "cdef",
        parse_model: "parse",
        transcription_model: "audio"
      }),
      {
        baseUrl: "https://api.example.com/v1",
        configured: true,
        tokenSuffix: "cdef",
        parseModel: "parse",
        transcriptionModel: "audio"
      }
    );
  });
});
