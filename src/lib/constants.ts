import type { BillingCycle, BillingModel, SubscriptionStatus } from "@/types/database";

export const categories = [
  "AI Tools",
  "Cloud",
  "Entertainment",
  "Storage",
  "Productivity",
  "Other"
] as const;

export const currencies = [
  "CNY",
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "HKD",
  "SGD",
  "AUD",
  "CAD"
] as const;

export const billingModels = [
  "standard",
  "free",
  "bundle"
] as const satisfies readonly BillingModel[];

export const billingCycles = [
  "free",
  "weekly",
  "monthly",
  "quarterly",
  "yearly"
] as const satisfies readonly BillingCycle[];

export const subscriptionStatuses = [
  "active",
  "paused",
  "cancelled"
] as const satisfies readonly SubscriptionStatus[];

export const paymentMethods = [
  "Credit Card",
  "Debit Card",
  "Apple Pay",
  "Alipay",
  "WeChat Pay",
  "PayPal",
  "Bank Transfer",
  "Other"
] as const;

export const subscriptionChannels = [
  "Direct",
  "App Store",
  "Google Play",
  "Stripe",
  "Paddle",
  "Alipay",
  "WeChat Pay",
  "Reseller",
  "Other"
] as const;
