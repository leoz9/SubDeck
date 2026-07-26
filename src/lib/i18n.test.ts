import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  dictionaries,
  flattenDictionaryKeys,
  normalizeLocale,
  resolveLocale
} from "./i18n.ts";

describe("internationalization", () => {
  it("keeps English and Chinese dictionary keys in parity", () => {
    assert.deepEqual(
      flattenDictionaryKeys(dictionaries.en),
      flattenDictionaryKeys(dictionaries["zh-CN"])
    );
  });

  it("normalizes browser locale values", () => {
    assert.equal(normalizeLocale("zh-CN"), "zh-CN");
    assert.equal(normalizeLocale("zh-TW"), "zh-CN");
    assert.equal(normalizeLocale("en-US"), "en");
    assert.equal(normalizeLocale("fr-FR"), "en");
  });

  it("prefers profile locale over cookie and browser locale", () => {
    assert.equal(resolveLocale("zh-CN", "en", "en-US"), "zh-CN");
    assert.equal(resolveLocale(null, "zh-CN", "en-US"), "zh-CN");
    assert.equal(resolveLocale(null, null, "zh-CN"), "zh-CN");
  });
});
