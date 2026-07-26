import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decryptToken, encryptToken, maskToken } from "./ai-credentials.ts";

const key = Buffer.alloc(32, 7).toString("base64");

describe("AI credential encryption", () => {
  it("round trips a token without storing plaintext", () => {
    const encrypted = encryptToken("sk-secret-value", key);
    assert.notEqual(encrypted.ciphertext, "sk-secret-value");
    assert.equal(decryptToken(encrypted, key), "sk-secret-value");
  });

  it("uses a fresh IV for each encryption", () => {
    assert.notEqual(encryptToken("same", key).iv, encryptToken("same", key).iv);
  });

  it("rejects modified authentication tags", () => {
    const encrypted = encryptToken("secret", key);
    assert.throws(() =>
      decryptToken({ ...encrypted, authTag: Buffer.alloc(16).toString("base64") }, key)
    );
  });

  it("reveals only the final four characters", () => {
    assert.equal(maskToken("sk-abcdefgh"), "••••efgh");
  });
});
