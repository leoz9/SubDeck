import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateAiBaseUrl } from "./ai-url.ts";

describe("AI Base URL validation", () => {
  it("normalizes a public HTTPS URL", async () => {
    assert.equal(
      await validateAiBaseUrl("https://api.example.com/v1/", {
        resolve: async () => ["93.184.216.34"]
      }),
      "https://api.example.com/v1"
    );
  });

  it("rejects credentials, query strings, and private destinations", async () => {
    await assert.rejects(() =>
      validateAiBaseUrl("https://user:pass@example.com/v1", {
        resolve: async () => ["93.184.216.34"]
      })
    );
    await assert.rejects(() =>
      validateAiBaseUrl("https://example.com/v1?token=x", {
        resolve: async () => ["93.184.216.34"]
      })
    );
    await assert.rejects(() =>
      validateAiBaseUrl("https://internal.example/v1", {
        resolve: async () => ["192.168.1.20"]
      })
    );
    await assert.rejects(() =>
      validateAiBaseUrl("https://metadata.example/v1", {
        resolve: async () => ["169.254.169.254"]
      })
    );
  });

  it("allows loopback HTTP only in development", async () => {
    assert.equal(
      await validateAiBaseUrl("http://127.0.0.1:11434/v1", {
        allowDevelopmentLoopback: true,
        resolve: async () => ["127.0.0.1"]
      }),
      "http://127.0.0.1:11434/v1"
    );
    await assert.rejects(() =>
      validateAiBaseUrl("http://127.0.0.1:11434/v1", {
        allowDevelopmentLoopback: false,
        resolve: async () => ["127.0.0.1"]
      })
    );
  });
});
