import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizeFrankfurterResponse } from "./exchange-rates";

describe("exchange rate normalization", () => {
  it("normalizes Frankfurter v2 row responses into a rate table", () => {
    const table = normalizeFrankfurterResponse([
      { date: "2026-07-05", base: "CNY", quote: "EUR", rate: 0.12884 },
      { date: "2026-07-05", base: "CNY", quote: "USD", rate: 0.14747 }
    ]);

    assert.deepEqual(table, {
      base: "CNY",
      date: "2026-07-05",
      rates: {
        EUR: 0.12884,
        USD: 0.14747
      }
    });
  });
});
