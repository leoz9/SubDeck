"use client";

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
import { FormField } from "@/components/form-field";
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
import type { Subscription } from "@/types/database";

type Action = (formData: FormData) => void | Promise<void>;

const defaults = {
  category: "Other",
  currency: "CNY",
  billing_model: "standard",
  billing_cycle: "monthly",
  status: "active",
  reminder_days: [1, 3, 7],
  email_reminder_enabled: true
} as const;

function formatPriceLines(subscription?: Subscription) {
  if (!subscription?.price_lines.length) {
    return "";
  }

  return JSON.stringify(subscription.price_lines, null, 2);
}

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
      toast.error("Bundle Price Lines must be a valid JSON array.");
      priceLines.focus();
      return;
    }
  }

  const reminderDays = form.elements.namedItem("reminder_days") as HTMLInputElement | null;
  const reminderValue = reminderDays?.value.trim();

  if (reminderDays && reminderValue && !/^\d+(\s*,\s*\d+)*$/.test(reminderValue)) {
    event.preventDefault();
    toast.error("Reminder Days must be comma-separated numbers, e.g. 1, 3, 7.");
    reminderDays.focus();
  }
}

export function SubscriptionForm({
  subscription,
  action,
  mode
}: {
  subscription?: Subscription;
  action: Action;
  mode: "create" | "edit";
}) {
  return (
    <form action={action} onSubmit={validateBeforeSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{mode === "create" ? "New Subscription" : "Edit Subscription"}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <FormField label="Name" htmlFor="name">
            <Input
              id="name"
              name="name"
              required
              defaultValue={subscription?.name ?? ""}
              placeholder="ChatGPT Plus"
            />
          </FormField>
          <FormField label="Category" htmlFor="category">
            <Select name="category" defaultValue={subscription?.category ?? defaults.category}>
              <SelectTrigger id="category">
                <SelectValue placeholder="Choose category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Amount" htmlFor="amount">
            <Input
              id="amount"
              name="amount"
              required
              type="number"
              min="0"
              step="0.01"
              defaultValue={subscription?.amount ?? ""}
              placeholder="20"
            />
          </FormField>
          <FormField label="Billing Model" htmlFor="billing_model">
            <Select
              name="billing_model"
              defaultValue={subscription?.billing_model ?? defaults.billing_model}
            >
              <SelectTrigger id="billing_model">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {billingModels.map((model) => (
                  <SelectItem key={model} value={model}>
                    {model[0].toUpperCase() + model.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Currency" htmlFor="currency">
            <Select name="currency" defaultValue={subscription?.currency ?? defaults.currency}>
              <SelectTrigger id="currency">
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
          <FormField label="Billing Cycle" htmlFor="billing_cycle">
            <Select
              name="billing_cycle"
              defaultValue={subscription?.billing_cycle ?? defaults.billing_cycle}
            >
              <SelectTrigger id="billing_cycle">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {billingCycles.map((cycle) => (
                  <SelectItem key={cycle} value={cycle}>
                    {cycle[0].toUpperCase() + cycle.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Subscription Channel" htmlFor="subscription_channel">
            <Select
              name="subscription_channel"
              defaultValue={subscription?.subscription_channel ?? "Direct"}
            >
              <SelectTrigger id="subscription_channel">
                <SelectValue placeholder="Where it renews" />
              </SelectTrigger>
              <SelectContent>
                {subscriptionChannels.map((channel) => (
                  <SelectItem key={channel} value={channel}>
                    {channel}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Next Billing Date" htmlFor="next_billing_date">
            <Input
              id="next_billing_date"
              name="next_billing_date"
              required
              type="date"
              defaultValue={subscription?.next_billing_date ?? ""}
            />
          </FormField>
          <FormField label="Expires At" htmlFor="expires_at">
            <Input
              id="expires_at"
              name="expires_at"
              type="date"
              defaultValue={subscription?.expires_at ?? ""}
            />
          </FormField>
          <FormField label="Payment Method" htmlFor="payment_method">
            <Select name="payment_method" defaultValue={subscription?.payment_method ?? "Other"}>
              <SelectTrigger id="payment_method">
                <SelectValue placeholder="Payment method" />
              </SelectTrigger>
              <SelectContent>
                {paymentMethods.map((method) => (
                  <SelectItem key={method} value={method}>
                    {method}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Status" htmlFor="status">
            <Select name="status" defaultValue={subscription?.status ?? defaults.status}>
              <SelectTrigger id="status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {subscriptionStatuses.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status[0].toUpperCase() + status.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Website URL" htmlFor="website_url">
            <Input
              id="website_url"
              name="website_url"
              type="url"
              defaultValue={subscription?.website_url ?? ""}
              placeholder="https://..."
            />
          </FormField>
          <FormField label="Cancel URL" htmlFor="cancel_url">
            <Input
              id="cancel_url"
              name="cancel_url"
              type="url"
              defaultValue={subscription?.cancel_url ?? ""}
              placeholder="https://..."
            />
          </FormField>
          <FormField
            label="Reminder Days"
            htmlFor="reminder_days"
            hint="Comma-separated days before billing."
          >
            <Input
              id="reminder_days"
              name="reminder_days"
              defaultValue={(subscription?.reminder_days ?? defaults.reminder_days).join(", ")}
              placeholder="1, 3, 7"
            />
          </FormField>
          <FormField label="Tags" htmlFor="tags" hint="Comma-separated labels.">
            <Input
              id="tags"
              name="tags"
              defaultValue={(subscription?.tags ?? []).join(", ")}
              placeholder="AI, Work, Family"
            />
          </FormField>
          <FormField label="Email Reminders" htmlFor="email_reminder_enabled">
            <div className="flex h-10 items-center gap-3 rounded-md border px-3">
              <Switch
                id="email_reminder_enabled"
                name="email_reminder_enabled"
                defaultChecked={subscription?.email_reminder_enabled ?? defaults.email_reminder_enabled}
              />
              <span className="text-sm text-muted-foreground">Send reminders for this subscription</span>
            </div>
          </FormField>
          <div className="md:col-span-2">
            <FormField
              label="Bundle Price Lines"
              htmlFor="price_lines"
              hint="JSON array for combination subscriptions."
            >
              <Textarea
                id="price_lines"
                name="price_lines"
                defaultValue={formatPriceLines(subscription)}
                placeholder={'[{"label":"Family plan","amount":20,"currency":"USD","billing_cycle":"monthly"}]'}
                rows={5}
              />
            </FormField>
          </div>
          <div className="md:col-span-2">
            <FormField label="Description" htmlFor="description">
              <Textarea
                id="description"
                name="description"
                defaultValue={subscription?.description ?? ""}
                placeholder="Optional description"
              />
            </FormField>
          </div>
          <div className="md:col-span-2">
            <FormField label="Notes" htmlFor="notes">
              <Textarea
                id="notes"
                name="notes"
                defaultValue={subscription?.notes ?? ""}
                placeholder="Private notes"
              />
            </FormField>
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end gap-3">
        <Button asChild variant="outline">
          <Link href="/subscriptions">Cancel</Link>
        </Button>
        <SubmitButton>{mode === "create" ? "Add Subscription" : "Save Changes"}</SubmitButton>
      </div>
    </form>
  );
}
