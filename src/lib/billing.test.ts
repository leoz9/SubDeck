import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  convertCurrencyAmount,
  getDaysUntilBilling,
  getDaysUntilExpiration,
  getConvertedMonthlyCost,
  getConvertedYearlyCost,
  getMonthlyCost,
  getNextBillingDate,
  getYearlyCost,
  isExpiringSoon,
  isDueSoon
} from "./billing";

describe("billing calculations", () => {
  it("calculates monthly costs by billing cycle", () => {
    assert.equal(getMonthlyCost({ amount: 0, billing_cycle: "free" }), 0);
    assert.equal(getMonthlyCost({ amount: 12, billing_cycle: "weekly" }), 52);
    assert.equal(getMonthlyCost({ amount: 48, billing_cycle: "monthly" }), 48);
    assert.equal(getMonthlyCost({ amount: 90, billing_cycle: "quarterly" }), 30);
    assert.equal(getMonthlyCost({ amount: 120, billing_cycle: "yearly" }), 10);
  });

  it("calculates yearly costs by billing cycle", () => {
    assert.equal(getYearlyCost({ amount: 0, billing_cycle: "free" }), 0);
    assert.equal(getYearlyCost({ amount: 12, billing_cycle: "weekly" }), 624);
    assert.equal(getYearlyCost({ amount: 48, billing_cycle: "monthly" }), 576);
    assert.equal(getYearlyCost({ amount: 90, billing_cycle: "quarterly" }), 360);
    assert.equal(getYearlyCost({ amount: 120, billing_cycle: "yearly" }), 120);
  });

  it("calculates the next billing date from the current billing date", () => {
    const current = new Date("2026-07-10T00:00:00.000Z");

    assert.equal(
      getNextBillingDate(current, "weekly").toISOString().slice(0, 10),
      "2026-07-17"
    );
    assert.equal(getNextBillingDate(current, "monthly").toISOString().slice(0, 10), "2026-08-10");
    assert.equal(
      getNextBillingDate(current, "quarterly").toISOString().slice(0, 10),
      "2026-10-10"
    );
    assert.equal(
      getNextBillingDate(current, "yearly").toISOString().slice(0, 10),
      "2027-07-10"
    );
  });

  it("calculates due soon dates inclusively for today through the window", () => {
    const today = new Date("2026-07-05T00:00:00.000Z");

    assert.equal(getDaysUntilBilling("2026-07-05", today), 0);
    assert.equal(getDaysUntilBilling("2026-07-12", today), 7);
    assert.equal(isDueSoon("2026-07-12", 7, today), true);
    assert.equal(isDueSoon("2026-07-13", 7, today), false);
    assert.equal(isDueSoon("2026-07-04", 7, today), false);
  });

  it("calculates bundle subscriptions from price lines", () => {
    const bundle = {
      amount: 0,
      currency: "USD",
      billing_cycle: "monthly" as const,
      billing_model: "bundle" as const,
      price_lines: [
        {
          id: "line_1",
          label: "Family plan",
          amount: 20,
          currency: "USD",
          billing_cycle: "monthly" as const
        },
        {
          id: "line_2",
          label: "Annual cloud add-on",
          amount: 120,
          currency: "USD",
          billing_cycle: "yearly" as const
        },
        {
          id: "line_3",
          label: "Free seat",
          amount: 0,
          currency: "USD",
          billing_cycle: "free" as const
        }
      ]
    };

    assert.equal(getMonthlyCost(bundle), 30);
    assert.equal(getYearlyCost(bundle), 360);
  });

  it("converts subscription costs into a base currency with latest rates", () => {
    const rates = {
      base: "CNY",
      date: "2026-07-06",
      rates: {
        USD: 0.14,
        EUR: 0.13
      }
    };
    const subscription = {
      amount: 20,
      currency: "USD",
      billing_cycle: "monthly" as const
    };

    assert.equal(convertCurrencyAmount(20, "USD", rates), 142.86);
    assert.equal(getConvertedMonthlyCost(subscription, rates), 142.86);
    assert.equal(getConvertedYearlyCost(subscription, rates), 1714.29);
  });

  it("detects expiring subscriptions inclusively through the warning window", () => {
    const today = new Date("2026-07-06T00:00:00.000Z");

    assert.equal(getDaysUntilExpiration("2026-07-06", today), 0);
    assert.equal(isExpiringSoon("2026-08-05", 30, today), true);
    assert.equal(isExpiringSoon("2026-08-06", 30, today), false);
    assert.equal(isExpiringSoon(null, 30, today), false);
  });
});
