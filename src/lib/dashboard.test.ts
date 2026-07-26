import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getDashboardMetrics } from "./dashboard";
import type { Subscription } from "@/types/database";

const baseSubscription: Subscription = {
  id: "sub_1",
  user_id: "user_1",
  name: "Base",
  description: null,
  category: "Other",
  amount: 10,
  currency: "CNY",
  billing_cycle: "monthly",
  billing_model: "standard",
  subscription_channel: "Direct",
  tags: [],
  expires_at: null,
  price_lines: [],
  next_billing_date: "2026-07-10",
  payment_method: null,
  website_url: null,
  cancel_url: null,
  reminder_days: [1, 3, 7],
  email_reminder_enabled: true,
  status: "active",
  notes: null,
  created_at: "2026-07-01T00:00:00.000Z",
  updated_at: "2026-07-01T00:00:00.000Z"
};

describe("dashboard metrics", () => {
  it("groups spend by currency and excludes inactive subscriptions", () => {
    const metrics = getDashboardMetrics(
      [
        {
          ...baseSubscription,
          id: "sub_1",
          name: "ChatGPT Plus",
          category: "AI Tools",
          amount: 20,
          currency: "USD",
          billing_cycle: "monthly",
          next_billing_date: "2026-07-08"
        },
        {
          ...baseSubscription,
          id: "sub_2",
          name: "iCloud",
          category: "Storage",
          amount: 21,
          currency: "CNY",
          billing_cycle: "monthly",
          next_billing_date: "2026-07-20"
        },
        {
          ...baseSubscription,
          id: "sub_3",
          name: "Annual Tool",
          category: "AI Tools",
          amount: 120,
          currency: "USD",
          billing_cycle: "yearly",
          next_billing_date: "2026-08-01"
        },
        {
          ...baseSubscription,
          id: "sub_4",
          name: "Cancelled",
          amount: 1000,
          status: "cancelled"
        }
      ],
      new Date("2026-07-05T00:00:00.000Z")
    );

    assert.equal(metrics.activeCount, 3);
    assert.equal(metrics.dueSoonCount, 1);
    assert.deepEqual(metrics.monthlySpendByCurrency, [
      { currency: "CNY", amount: 21 },
      { currency: "USD", amount: 30 }
    ]);
    assert.deepEqual(metrics.yearlySpendByCurrency, [
      { currency: "CNY", amount: 252 },
      { currency: "USD", amount: 360 }
    ]);
  });

  it("returns upcoming, top expensive, and category breakdown lists", () => {
    const metrics = getDashboardMetrics(
      [
        {
          ...baseSubscription,
          id: "sub_1",
          name: "Weekly",
          category: "Cloud",
          amount: 12,
          billing_cycle: "weekly",
          next_billing_date: "2026-07-07"
        },
        {
          ...baseSubscription,
          id: "sub_2",
          name: "Yearly",
          category: "Cloud",
          amount: 120,
          billing_cycle: "yearly",
          next_billing_date: "2026-08-01"
        },
        {
          ...baseSubscription,
          id: "sub_3",
          name: "Paused",
          status: "paused",
          next_billing_date: "2026-07-06"
        }
      ],
      new Date("2026-07-05T00:00:00.000Z")
    );

    assert.deepEqual(metrics.upcoming.map((subscription) => subscription.name), [
      "Weekly",
      "Yearly"
    ]);
    assert.deepEqual(metrics.topExpensive.map((item) => item.subscription.name), [
      "Weekly",
      "Yearly"
    ]);
    assert.deepEqual(metrics.categoryBreakdown, [
      { category: "Cloud", currency: "CNY", amount: 62 }
    ]);
  });

  it("calculates converted totals, tag breakdown, bundle spend, and expiring soon", () => {
    const rates = {
      base: "CNY",
      date: "2026-07-06",
      rates: {
        USD: 0.14
      }
    };
    const metrics = getDashboardMetrics(
      [
        {
          ...baseSubscription,
          id: "sub_1",
          name: "AI Bundle",
          category: "AI Tools",
          currency: "USD",
          billing_model: "bundle",
          subscription_channel: "App Store",
          tags: ["AI", "Work"],
          expires_at: "2026-08-05",
          price_lines: [
            {
              id: "line_1",
              label: "Monthly seat",
              amount: 20,
              currency: "USD",
              billing_cycle: "monthly"
            },
            {
              id: "line_2",
              label: "Annual add-on",
              amount: 120,
              currency: "USD",
              billing_cycle: "yearly"
            }
          ]
        },
        {
          ...baseSubscription,
          id: "sub_2",
          name: "Free Trial",
          billing_model: "free",
          amount: 0,
          billing_cycle: "free",
          tags: ["Trial"],
          expires_at: "2026-07-20"
        }
      ],
      new Date("2026-07-06T00:00:00.000Z"),
      {
        baseCurrency: "CNY",
        exchangeRates: rates
      }
    );

    assert.deepEqual(metrics.monthlySpendByCurrency, [
      { currency: "CNY", amount: 0 },
      { currency: "USD", amount: 30 }
    ]);
    assert.equal(metrics.convertedMonthlySpend.amount, 214.29);
    assert.equal(metrics.convertedMonthlySpend.currency, "CNY");
    assert.equal(metrics.convertedYearlySpend.amount, 2571.43);
    assert.deepEqual(metrics.tagBreakdown, [
      { tag: "AI", currency: "USD", amount: 30 },
      { tag: "Work", currency: "USD", amount: 30 },
      { tag: "Trial", currency: "CNY", amount: 0 }
    ]);
    assert.equal(metrics.expiringSoonCount, 2);
    assert.deepEqual(metrics.expiringSoon.map((subscription) => subscription.name), [
      "Free Trial",
      "AI Bundle"
    ]);
  });
});
