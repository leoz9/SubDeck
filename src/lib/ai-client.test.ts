import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AiServiceError,
  parseSubscriptionText,
  transcribeAudio
} from "./ai-client.ts";

const config = {
  baseUrl: "https://api.example.com/v1",
  token: "sk-private",
  parseModel: "parse-model",
  transcriptionModel: "audio-model"
};

describe("OpenAI-compatible client", () => {
  it("sends deterministic context and parses strict JSON content", async () => {
    let capturedBody = "";
    const draft = await parseSubscriptionText(
      {
        text: "下周一 Netflix 15 美元月付",
        locale: "zh-CN",
        timeZone: "Asia/Shanghai",
        currentDate: "2026-07-26"
      },
      config,
      async (_input, init) => {
        capturedBody = String(init?.body);
        return new Response(JSON.stringify({
          choices: [{ message: { content: '{"name":"Netflix","amount":15,"currency":"USD","billing_cycle":"monthly","next_billing_date":"2026-07-27"}' } }]
        }));
      }
    );
    assert.equal(draft.name, "Netflix");
    assert.match(capturedBody, /Asia\/Shanghai/);
    assert.match(capturedBody, /2026-07-26/);
    assert.doesNotMatch(capturedBody, /sk-private/);
  });

  it("classifies upstream status codes without exposing response bodies", async () => {
    await assert.rejects(
      () => parseSubscriptionText(
        { text: "Netflix", locale: "en", timeZone: "UTC", currentDate: "2026-07-26" },
        config,
        async () => new Response("secret upstream detail", { status: 401 })
      ),
      (error: unknown) => error instanceof AiServiceError && error.code === "unauthorized" &&
        !error.message.includes("secret upstream detail")
    );
  });

  it("posts audio as multipart data and returns transcript text", async () => {
    let body: BodyInit | null | undefined;
    const result = await transcribeAudio(
      new File(["voice"], "voice.webm", { type: "audio/webm" }),
      config,
      async (_input, init) => {
        body = init?.body;
        return new Response(JSON.stringify({ text: "Netflix monthly" }));
      }
    );
    assert.equal(result, "Netflix monthly");
    assert.ok(body instanceof FormData);
    assert.equal(body.get("model"), "audio-model");
  });
});
