"use client";

import { Sparkles } from "lucide-react";
import { useI18n } from "@/components/locale-provider";
import type { TranslationKey } from "@/lib/i18n";

/** Required draft fields mapped to the labels already used by the form. */
const requiredFieldLabels: Record<string, TranslationKey> = {
  name: "subscriptions.name",
  amount: "subscriptions.amount",
  currency: "subscriptions.currency",
  billing_cycle: "subscriptions.billingCycle",
  next_billing_date: "subscriptions.nextBillingDate"
};

export type AiDraftBannerProps = {
  /** Required draft fields the model left empty or uncertain. */
  missingFields: readonly string[];
};

/**
 * Explains that the prefilled values came from AI and must be reviewed, and
 * names the required fields that still need attention.
 */
export function AiDraftBanner({ missingFields }: AiDraftBannerProps) {
  const { t, locale } = useI18n();
  const separator = locale === "zh-CN" ? "、" : ", ";
  const labels = missingFields
    .map((field) => requiredFieldLabels[field])
    .filter((key): key is TranslationKey => Boolean(key))
    .map((key) => t(key));

  return (
    <div
      role="status"
      className="flex flex-col gap-1 rounded-3xl border border-primary/30 bg-primary/[0.08] px-4 py-3 text-sm"
    >
      <p className="flex items-center gap-2 font-medium">
        <Sparkles className="size-4 shrink-0 text-primary" aria-hidden />
        {t("subscriptions.aiDraft")}
      </p>
      {labels.length > 0 ? (
        <p className="pl-6 text-xs text-muted-foreground">
          {t("draft.reviewFields", { fields: labels.join(separator) })}
        </p>
      ) : null}
    </div>
  );
}
