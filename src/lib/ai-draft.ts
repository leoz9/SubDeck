import { z } from "zod";
import {
  billingCycles,
  billingModels,
  subscriptionStatuses
} from "./constants";

const optionalDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional();

const priceLineDraftSchema = z.object({
  label: z.string().trim().min(1),
  amount: z.number().min(0),
  currency: z.string().trim().length(3).transform((value) => value.toUpperCase()),
  billing_cycle: z.enum(billingCycles),
  channel: z.string().trim().nullable().optional()
});

export const aiSubscriptionDraftSchema = z.object({
  name: z.string().trim().min(1).optional(),
  description: z.string().trim().nullable().optional(),
  category: z.string().trim().min(1).optional(),
  amount: z.number().min(0).optional(),
  currency: z.string().trim().length(3).transform((value) => value.toUpperCase()).optional(),
  billing_cycle: z.enum(billingCycles).optional(),
  billing_model: z.enum(billingModels).optional(),
  subscription_channel: z.string().trim().nullable().optional(),
  tags: z.array(z.string().trim().min(1)).optional(),
  expires_at: optionalDate,
  price_lines: z.array(priceLineDraftSchema).optional(),
  next_billing_date: optionalDate,
  payment_method: z.string().trim().nullable().optional(),
  website_url: z.string().url().nullable().optional(),
  cancel_url: z.string().url().nullable().optional(),
  reminder_days: z.array(z.number().int().min(0)).optional(),
  email_reminder_enabled: z.boolean().optional(),
  status: z.enum(subscriptionStatuses).optional(),
  notes: z.string().trim().nullable().optional()
}).strict();

export type AiSubscriptionDraft = z.infer<typeof aiSubscriptionDraftSchema>;

const requiredDraftFields = [
  "name",
  "amount",
  "currency",
  "billing_cycle",
  "next_billing_date"
] as const;

export function missingRequiredDraftFields(
  draft: AiSubscriptionDraft
): Array<(typeof requiredDraftFields)[number]> {
  return requiredDraftFields.filter((field) => draft[field] === undefined || draft[field] === null);
}

/**
 * Keeps AI values that are not part of a fixed option list out of the selects,
 * so an unrecognized model answer falls back to the form's own default instead
 * of blanking the control.
 */
export function pickDraftOption<T extends string>(
  options: readonly T[],
  value: string | null | undefined
): T | undefined {
  return value && (options as readonly string[]).includes(value) ? (value as T) : undefined;
}

/** Serializes draft bundle price lines for the form's JSON textarea. */
export function formatDraftPriceLines(draft?: AiSubscriptionDraft | null): string {
  return draft?.price_lines?.length ? JSON.stringify(draft.price_lines, null, 2) : "";
}
