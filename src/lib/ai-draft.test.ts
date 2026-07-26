import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  aiSubscriptionDraftSchema,
  formatDraftPriceLines,
  missingRequiredDraftFields,
  pickDraftOption
} from "./ai-draft.ts";
import { billingCycles, subscriptionStatuses } from "./constants.ts";

describe("AI subscription drafts", () => {
  it("accepts partial bilingual draft data and normalizes currency", () => {
    const result = aiSubscriptionDraftSchema.parse({
      name: "Netflix",
      amount: 15.49,
      currency: "usd",
      billing_cycle: "monthly"
    });
    assert.equal(result.currency, "USD");
    assert.equal(result.name, "Netflix");
  });

  it("rejects unsupported persisted enums", () => {
    assert.throws(() =>
      aiSubscriptionDraftSchema.parse({ name: "Test", billing_cycle: "sometimes" })
    );
  });

  it("reports required fields the user must confirm", () => {
    assert.deepEqual(missingRequiredDraftFields({ name: "Netflix" }), [
      "amount",
      "currency",
      "billing_cycle",
      "next_billing_date"
    ]);
  });

  it("treats an explicitly null required value as missing", () => {
    assert.deepEqual(
      missingRequiredDraftFields({
        name: "Netflix",
        amount: 15.49,
        currency: "USD",
        billing_cycle: "monthly",
        next_billing_date: null
      }),
      ["next_billing_date"]
    );
  });

  it("reports nothing missing once every required field is present", () => {
    assert.deepEqual(
      missingRequiredDraftFields({
        name: "Netflix",
        amount: 15.49,
        currency: "USD",
        billing_cycle: "monthly",
        next_billing_date: "2026-08-12"
      }),
      []
    );
  });
});

describe("draft to form default mapping", () => {
  it("keeps a draft value that belongs to the option list", () => {
    assert.equal(pickDraftOption(billingCycles, "monthly"), "monthly");
    assert.equal(pickDraftOption(subscriptionStatuses, "paused"), "paused");
  });

  it("drops values the select cannot represent so the form default wins", () => {
    assert.equal(pickDraftOption(billingCycles, "biweekly"), undefined);
    assert.equal(pickDraftOption(billingCycles, ""), undefined);
    assert.equal(pickDraftOption(billingCycles, null), undefined);
    assert.equal(pickDraftOption(billingCycles, undefined), undefined);
  });

  it("serializes bundle price lines only when the draft has them", () => {
    assert.equal(formatDraftPriceLines(null), "");
    assert.equal(formatDraftPriceLines({ name: "Netflix" }), "");
    assert.equal(formatDraftPriceLines({ price_lines: [] }), "");

    const serialized = formatDraftPriceLines({
      price_lines: [
        { label: "Base", amount: 10, currency: "USD", billing_cycle: "monthly" }
      ]
    });
    assert.deepEqual(JSON.parse(serialized), [
      { label: "Base", amount: 10, currency: "USD", billing_cycle: "monthly" }
    ]);
  });
});
