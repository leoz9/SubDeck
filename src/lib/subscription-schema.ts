import { z } from "zod";
import { billingCycles, billingModels, subscriptionStatuses } from "@/lib/constants";

const nullableUrl = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : null))
  .pipe(z.string().url().nullable());

const nullableString = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : null));

const nullableDate = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : null))
  .pipe(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").nullable());

const priceLineSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1),
  amount: z.coerce.number().min(0),
  currency: z.string().trim().min(3).max(3).transform((value) => value.toUpperCase()),
  billing_cycle: z.enum(billingCycles),
  channel: nullableString
});

function parseReminderDays(value: FormDataEntryValue | FormDataEntryValue[] | null) {
  const raw = Array.isArray(value) ? value.join(",") : String(value ?? "");
  const days = raw
    .split(",")
    .map((item) => Number(item.trim()))
    .filter((item) => Number.isInteger(item) && item >= 0);

  return days.length > 0 ? Array.from(new Set(days)).sort((a, b) => a - b) : [1, 3, 7];
}

function parseTags(value: FormDataEntryValue | FormDataEntryValue[] | null) {
  const raw = Array.isArray(value) ? value.join(",") : String(value ?? "");

  return Array.from(
    new Set(
      raw
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    )
  );
}

function parsePriceLines(value: FormDataEntryValue | FormDataEntryValue[] | null) {
  const raw = Array.isArray(value) ? value.join("\n") : String(value ?? "").trim();

  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as unknown;

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map((line, index) => {
      if (typeof line !== "object" || line === null) {
        return line;
      }

      return {
        id: `line_${index + 1}`,
        ...line
      };
    });
  } catch {
    return [];
  }
}

export const subscriptionFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  description: nullableString,
  category: z.string().trim().min(1, "Category is required"),
  amount: z.coerce.number().min(0, "Amount must be 0 or greater"),
  currency: z.string().trim().min(3).max(3).transform((value) => value.toUpperCase()),
  billing_cycle: z.enum(billingCycles),
  billing_model: z.enum(billingModels).default("standard"),
  subscription_channel: nullableString,
  tags: z.array(z.string().trim().min(1)).default([]),
  expires_at: nullableDate,
  price_lines: z.array(priceLineSchema).default([]),
  next_billing_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  payment_method: nullableString,
  website_url: nullableUrl,
  cancel_url: nullableUrl,
  reminder_days: z.array(z.number().int().min(0)).default([1, 3, 7]),
  email_reminder_enabled: z.boolean().default(true),
  status: z.enum(subscriptionStatuses),
  notes: nullableString
});

export type SubscriptionFormValues = z.infer<typeof subscriptionFormSchema>;

export function parseSubscriptionFormData(formData: FormData) {
  return subscriptionFormSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? undefined,
    category: formData.get("category"),
    amount: formData.get("amount"),
    currency: formData.get("currency"),
    billing_cycle: formData.get("billing_cycle"),
    billing_model: formData.get("billing_model") ?? "standard",
    subscription_channel: formData.get("subscription_channel") ?? undefined,
    tags: parseTags(formData.get("tags")),
    expires_at: formData.get("expires_at") ?? undefined,
    price_lines: parsePriceLines(formData.get("price_lines")),
    next_billing_date: formData.get("next_billing_date"),
    payment_method: formData.get("payment_method") ?? undefined,
    website_url: formData.get("website_url") ?? undefined,
    cancel_url: formData.get("cancel_url") ?? undefined,
    reminder_days: parseReminderDays(formData.get("reminder_days")),
    email_reminder_enabled: formData.get("email_reminder_enabled") === "on",
    status: formData.get("status"),
    notes: formData.get("notes") ?? undefined
  });
}

export const settingsFormSchema = z.object({
  display_name: nullableString,
  default_currency: z.string().trim().min(3).max(3).transform((value) => value.toUpperCase()),
  reminder_email: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : null))
    .pipe(z.string().email().nullable()),
  email_reminder_enabled: z.boolean().default(true),
  reminder_time: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:mm")
});

export type SettingsFormValues = z.infer<typeof settingsFormSchema>;

export function parseSettingsFormData(formData: FormData) {
  return settingsFormSchema.safeParse({
    display_name: formData.get("display_name") ?? undefined,
    default_currency: formData.get("default_currency"),
    reminder_email: formData.get("reminder_email") ?? undefined,
    email_reminder_enabled: formData.get("email_reminder_enabled") === "on",
    reminder_time: formData.get("reminder_time")
  });
}
