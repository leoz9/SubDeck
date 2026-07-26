"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  billingModels,
  billingCycles,
  categories,
  currencies,
  paymentMethods,
  subscriptionChannels,
  subscriptionStatuses
} from "@/lib/constants";
import { AiDraftBanner } from "@/components/ai-draft-banner";
import { FormField } from "@/components/form-field";
import { useI18n } from "@/components/locale-provider";
import { clearPreviewDraft, readPreviewDraft } from "@/components/smart-entry-provider";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  formatDraftPriceLines,
  missingRequiredDraftFields,
  pickDraftOption as pickOption,
  type AiSubscriptionDraft
} from "@/lib/ai-draft";
import { cn } from "@/lib/utils";
import type { Subscription } from "@/types/database";

type Action = (formData: FormData) => void | Promise<void>;

const defaults = {
  category: "Other",
  currency: "CNY",
  billing_model: "standard",
  billing_cycle: "monthly",
  channel: "Direct",
  payment_method: "Other",
  status: "active",
  reminder_days: [1, 3, 7],
  email_reminder_enabled: true
} as const;

/** Amber emphasis for required values the AI draft left empty or uncertain. */
const missingFieldClass = "border-amber-400 ring-2 ring-amber-400/40";

function formatPriceLines(subscription?: Subscription, draft?: AiSubscriptionDraft | null) {
  if (subscription) {
    return subscription.price_lines.length
      ? JSON.stringify(subscription.price_lines, null, 2)
      : "";
  }

  return formatDraftPriceLines(draft);
}

export function SubscriptionForm({
  subscription,
  action,
  mode,
  draft,
  draftId
}: {
  subscription?: Subscription;
  action: Action;
  mode: "create" | "edit";
  /** Validated AI draft loaded server-side for the signed-in owner. */
  draft?: AiSubscriptionDraft | null;
  /** Opaque draft identifier, also used to recover preview-mode drafts. */
  draftId?: string;
}) {
  const { t } = useI18n();
  const [previewDraft, setPreviewDraft] = useState<AiSubscriptionDraft | null>(null);

  // Local preview mode keeps the draft in session storage, so it can only be
  // read after mount. The form remounts once it arrives to apply the defaults.
  useEffect(() => {
    if (!draftId || draft) {
      setPreviewDraft(null);
      return;
    }
    setPreviewDraft(readPreviewDraft(draftId));
  }, [draft, draftId]);

  const activeDraft = draft ?? previewDraft;
  const missingFields: string[] = activeDraft ? missingRequiredDraftFields(activeDraft) : [];
  const isMissing = (field: string) => missingFields.includes(field);
  const requiredHint = (field: string) =>
    isMissing(field) ? t("subscriptions.requiredReview") : undefined;

  /**
   * Catch free-text mistakes on the client so a server-side validation redirect
   * never wipes what the user has typed.
   */
  function validateBeforeSubmit(event: React.FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const priceLines = form.elements.namedItem("price_lines") as HTMLTextAreaElement | null;
    const priceLinesValue = priceLines?.value.trim();

    if (priceLines && priceLinesValue) {
      let valid = false;
      try {
        valid = Array.isArray(JSON.parse(priceLinesValue));
      } catch {
        valid = false;
      }

      if (!valid) {
        event.preventDefault();
        toast.error(t("validation.invalidJson"));
        priceLines.focus();
        return;
      }
    }

    const reminderDays = form.elements.namedItem("reminder_days") as HTMLInputElement | null;
    const reminderValue = reminderDays?.value.trim();

    if (reminderDays && reminderValue && !/^\d+(\s*,\s*\d+)*$/.test(reminderValue)) {
      event.preventDefault();
      toast.error(t("validation.invalidReminderDays"));
      reminderDays.focus();
      return;
    }

    // The server action deletes stored drafts; preview drafts are local only.
    if (draftId && previewDraft) {
      clearPreviewDraft(draftId);
    }
  }

  return (
    <form
      key={activeDraft ? `ai-draft-${draftId ?? ""}` : "manual"}
      action={action}
      onSubmit={validateBeforeSubmit}
      className="space-y-6"
    >
      {activeDraft ? <AiDraftBanner missingFields={missingFields} /> : null}
      {draft && draftId ? <input type="hidden" name="ai_draft_id" value={draftId} /> : null}
      <Card>
        <CardHeader>
          <CardTitle>
            {mode === "create" ? t("subscriptions.new") : t("subscriptions.edit")}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <FormField label={t("subscriptions.name")} htmlFor="name" hint={requiredHint("name")}>
            <Input
              id="name"
              name="name"
              required
              defaultValue={subscription?.name ?? activeDraft?.name ?? ""}
              placeholder="ChatGPT Plus"
              className={cn(isMissing("name") && missingFieldClass)}
            />
          </FormField>
          <FormField label={t("subscriptions.category")} htmlFor="category">
            <Select
              name="category"
              defaultValue={
                subscription?.category ??
                pickOption(categories, activeDraft?.category) ??
                defaults.category
              }
            >
              <SelectTrigger id="category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {t(`enum.category.${category}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField
            label={t("subscriptions.amount")}
            htmlFor="amount"
            hint={requiredHint("amount")}
          >
            <Input
              id="amount"
              name="amount"
              required
              type="number"
              min="0"
              step="0.01"
              defaultValue={subscription?.amount ?? activeDraft?.amount ?? ""}
              placeholder="20"
              className={cn(isMissing("amount") && missingFieldClass)}
            />
          </FormField>
          <FormField label={t("subscriptions.billingModel")} htmlFor="billing_model">
            <Select
              name="billing_model"
              defaultValue={
                subscription?.billing_model ??
                pickOption(billingModels, activeDraft?.billing_model) ??
                defaults.billing_model
              }
            >
              <SelectTrigger id="billing_model">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {billingModels.map((model) => (
                  <SelectItem key={model} value={model}>
                    {t(`enum.billingModel.${model}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField
            label={t("subscriptions.currency")}
            htmlFor="currency"
            hint={requiredHint("currency")}
          >
            <Select
              name="currency"
              defaultValue={
                subscription?.currency ??
                pickOption(currencies, activeDraft?.currency) ??
                defaults.currency
              }
            >
              <SelectTrigger id="currency" className={cn(isMissing("currency") && missingFieldClass)}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {currencies.map((currency) => (
                  <SelectItem key={currency} value={currency}>
                    {currency}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField
            label={t("subscriptions.billingCycle")}
            htmlFor="billing_cycle"
            hint={requiredHint("billing_cycle")}
          >
            <Select
              name="billing_cycle"
              defaultValue={
                subscription?.billing_cycle ??
                pickOption(billingCycles, activeDraft?.billing_cycle) ??
                defaults.billing_cycle
              }
            >
              <SelectTrigger
                id="billing_cycle"
                className={cn(isMissing("billing_cycle") && missingFieldClass)}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {billingCycles.map((cycle) => (
                  <SelectItem key={cycle} value={cycle}>
                    {t(`enum.cycle.${cycle}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label={t("subscriptions.channel")} htmlFor="subscription_channel">
            <Select
              name="subscription_channel"
              defaultValue={
                subscription?.subscription_channel ??
                pickOption(subscriptionChannels, activeDraft?.subscription_channel) ??
                defaults.channel
              }
            >
              <SelectTrigger id="subscription_channel">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {subscriptionChannels.map((channel) => (
                  <SelectItem key={channel} value={channel}>
                    {t(`enum.channel.${channel}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField
            label={t("subscriptions.nextBillingDate")}
            htmlFor="next_billing_date"
            hint={requiredHint("next_billing_date")}
          >
            <Input
              id="next_billing_date"
              name="next_billing_date"
              required
              type="date"
              defaultValue={subscription?.next_billing_date ?? activeDraft?.next_billing_date ?? ""}
              className={cn(isMissing("next_billing_date") && missingFieldClass)}
            />
          </FormField>
          <FormField label={t("subscriptions.expiresAt")} htmlFor="expires_at">
            <Input
              id="expires_at"
              name="expires_at"
              type="date"
              defaultValue={subscription?.expires_at ?? activeDraft?.expires_at ?? ""}
            />
          </FormField>
          <FormField label={t("subscriptions.paymentMethod")} htmlFor="payment_method">
            <Select
              name="payment_method"
              defaultValue={
                subscription?.payment_method ??
                pickOption(paymentMethods, activeDraft?.payment_method) ??
                defaults.payment_method
              }
            >
              <SelectTrigger id="payment_method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {paymentMethods.map((method) => (
                  <SelectItem key={method} value={method}>
                    {t(`enum.paymentMethod.${method}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label={t("subscriptions.status")} htmlFor="status">
            <Select
              name="status"
              defaultValue={
                subscription?.status ??
                pickOption(subscriptionStatuses, activeDraft?.status) ??
                defaults.status
              }
            >
              <SelectTrigger id="status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {subscriptionStatuses.map((status) => (
                  <SelectItem key={status} value={status}>
                    {t(`enum.status.${status}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label={t("subscriptions.website")} htmlFor="website_url">
            <Input
              id="website_url"
              name="website_url"
              type="url"
              defaultValue={subscription?.website_url ?? activeDraft?.website_url ?? ""}
              placeholder="https://..."
            />
          </FormField>
          <FormField label={t("subscriptions.cancelUrl")} htmlFor="cancel_url">
            <Input
              id="cancel_url"
              name="cancel_url"
              type="url"
              defaultValue={subscription?.cancel_url ?? activeDraft?.cancel_url ?? ""}
              placeholder="https://..."
            />
          </FormField>
          <FormField
            label={t("subscriptions.reminderDays")}
            htmlFor="reminder_days"
            hint={t("subscriptions.reminderHint")}
          >
            <Input
              id="reminder_days"
              name="reminder_days"
              defaultValue={(
                subscription?.reminder_days ??
                activeDraft?.reminder_days ??
                defaults.reminder_days
              ).join(", ")}
              placeholder="1, 3, 7"
            />
          </FormField>
          <FormField
            label={t("subscriptions.tags")}
            htmlFor="tags"
            hint={t("subscriptions.tagsHint")}
          >
            <Input
              id="tags"
              name="tags"
              defaultValue={(subscription?.tags ?? activeDraft?.tags ?? []).join(", ")}
              placeholder="AI, Work, Family"
            />
          </FormField>
          <FormField label={t("subscriptions.emailReminders")} htmlFor="email_reminder_enabled">
            <div className="flex h-10 items-center gap-3 rounded-md border px-3">
              <Switch
                id="email_reminder_enabled"
                name="email_reminder_enabled"
                defaultChecked={
                  subscription?.email_reminder_enabled ??
                  activeDraft?.email_reminder_enabled ??
                  defaults.email_reminder_enabled
                }
              />
              <span className="text-sm text-muted-foreground">
                {t("subscriptions.emailRemindersHint")}
              </span>
            </div>
          </FormField>
          <div className="md:col-span-2">
            <FormField
              label={t("subscriptions.priceLines")}
              htmlFor="price_lines"
              hint={t("subscriptions.priceLinesHint")}
            >
              <Textarea
                id="price_lines"
                name="price_lines"
                defaultValue={formatPriceLines(subscription, activeDraft)}
                placeholder={'[{"label":"Family plan","amount":20,"currency":"USD","billing_cycle":"monthly"}]'}
                rows={5}
              />
            </FormField>
          </div>
          <div className="md:col-span-2">
            <FormField label={t("subscriptions.description")} htmlFor="description">
              <Textarea
                id="description"
                name="description"
                defaultValue={subscription?.description ?? activeDraft?.description ?? ""}
              />
            </FormField>
          </div>
          <div className="md:col-span-2">
            <FormField label={t("subscriptions.notes")} htmlFor="notes">
              <Textarea
                id="notes"
                name="notes"
                defaultValue={subscription?.notes ?? activeDraft?.notes ?? ""}
              />
            </FormField>
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end gap-3">
        <Button asChild variant="outline">
          <Link href="/subscriptions">{t("common.cancel")}</Link>
        </Button>
        <SubmitButton>
          {mode === "create" ? t("subscriptions.add") : t("common.save")}
        </SubmitButton>
      </div>
    </form>
  );
}
