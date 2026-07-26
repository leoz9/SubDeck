import type { BillingCycle, BillingModel, PriceLine } from "@/types/database";

type Billable = {
  amount: number | string;
  currency?: string;
  billing_cycle: BillingCycle;
  billing_model?: BillingModel;
  price_lines?: PriceLine[] | null;
};

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export type ExchangeRateTable = {
  base: string;
  date: string;
  rates: Record<string, number>;
};

export type CurrencyAmount = {
  currency: string;
  amount: number;
};

function toAmount(amount: number | string): number {
  return typeof amount === "number" ? amount : Number(amount);
}

export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function costForCycle(amount: number, billingCycle: BillingCycle, period: "monthly" | "yearly") {
  if (billingCycle === "free") {
    return 0;
  }

  if (period === "monthly") {
    switch (billingCycle) {
      case "weekly":
        return roundMoney((amount * 52) / 12);
      case "monthly":
        return roundMoney(amount);
      case "quarterly":
        return roundMoney(amount / 3);
      case "yearly":
        return roundMoney(amount / 12);
    }
  }

  switch (billingCycle) {
    case "weekly":
      return roundMoney(amount * 52);
    case "monthly":
      return roundMoney(amount * 12);
    case "quarterly":
      return roundMoney(amount * 4);
    case "yearly":
      return roundMoney(amount);
  }
}

function getBillableLines(subscription: Billable): PriceLine[] {
  if (subscription.billing_model === "bundle" && subscription.price_lines?.length) {
    return subscription.price_lines;
  }

  return [
    {
      id: "primary",
      label: "Primary",
      amount: toAmount(subscription.amount),
      currency: subscription.currency ?? "CNY",
      billing_cycle:
        subscription.billing_model === "free" ? "free" : subscription.billing_cycle
    }
  ];
}

function addCurrencyAmount(map: Map<string, number>, currency: string, amount: number) {
  map.set(currency, roundMoney((map.get(currency) ?? 0) + amount));
}

export function getCostsByCurrency(
  subscription: Billable,
  period: "monthly" | "yearly"
): CurrencyAmount[] {
  const costs = new Map<string, number>();

  for (const line of getBillableLines(subscription)) {
    addCurrencyAmount(
      costs,
      line.currency.toUpperCase(),
      costForCycle(toAmount(line.amount), line.billing_cycle, period)
    );
  }

  return Array.from(costs.entries())
    .map(([currency, amount]) => ({ currency, amount: roundMoney(amount) }))
    .sort((a, b) => a.currency.localeCompare(b.currency));
}

export function getMonthlyCost(subscription: Billable): number {
  return roundMoney(
    getCostsByCurrency(subscription, "monthly").reduce((total, item) => total + item.amount, 0)
  );
}

export function getYearlyCost(subscription: Billable): number {
  return roundMoney(
    getCostsByCurrency(subscription, "yearly").reduce((total, item) => total + item.amount, 0)
  );
}

export function convertCurrencyAmount(
  amount: number,
  currency: string,
  exchangeRates: ExchangeRateTable
): number {
  const sourceCurrency = currency.toUpperCase();
  const baseCurrency = exchangeRates.base.toUpperCase();

  if (sourceCurrency === baseCurrency) {
    return roundMoney(amount);
  }

  const rate = exchangeRates.rates[sourceCurrency];

  if (!rate || rate <= 0) {
    return Number.NaN;
  }

  return roundMoney(amount / rate);
}

export function getConvertedMonthlyCost(
  subscription: Billable,
  exchangeRates: ExchangeRateTable
): number {
  return roundMoney(
    getCostsByCurrency(subscription, "monthly").reduce((total, item) => {
      const converted = convertCurrencyAmount(item.amount, item.currency, exchangeRates);
      return Number.isFinite(converted) ? total + converted : total;
    }, 0)
  );
}

export function getConvertedYearlyCost(
  subscription: Billable,
  exchangeRates: ExchangeRateTable
): number {
  return roundMoney(
    getCostsByCurrency(subscription, "yearly").reduce((total, item) => {
      const converted = convertCurrencyAmount(item.amount, item.currency, exchangeRates);
      return Number.isFinite(converted) ? total + converted : total;
    }, 0)
  );
}

export function dateToDateOnly(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function parseDateOnly(value: string | Date): Date {
  if (value instanceof Date) {
    return new Date(
      Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate())
    );
  }

  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function getNextBillingDate(
  currentDate: string | Date,
  billingCycle: BillingCycle
): Date {
  const current = parseDateOnly(currentDate);
  const year = current.getUTCFullYear();
  const month = current.getUTCMonth();
  const day = current.getUTCDate();

  switch (billingCycle) {
    case "free":
      return current;
    case "weekly":
      return new Date(Date.UTC(year, month, day + 7));
    case "monthly":
      return new Date(Date.UTC(year, month + 1, day));
    case "quarterly":
      return new Date(Date.UTC(year, month + 3, day));
    case "yearly":
      return new Date(Date.UTC(year + 1, month, day));
  }
}

export function getDaysUntilBilling(
  nextBillingDate: string | Date,
  today: Date = new Date()
): number {
  const billingDate = parseDateOnly(nextBillingDate);
  const todayDate = parseDateOnly(today);

  return Math.round(
    (billingDate.getTime() - todayDate.getTime()) / MILLISECONDS_PER_DAY
  );
}

export function getDaysUntilExpiration(
  expiresAt: string | Date | null | undefined,
  today: Date = new Date()
): number | null {
  if (!expiresAt) {
    return null;
  }

  const expirationDate = parseDateOnly(expiresAt);
  const todayDate = parseDateOnly(today);

  return Math.round(
    (expirationDate.getTime() - todayDate.getTime()) / MILLISECONDS_PER_DAY
  );
}

export function isDueSoon(
  nextBillingDate: string | Date,
  days = 7,
  today: Date = new Date()
): boolean {
  const daysUntilBilling = getDaysUntilBilling(nextBillingDate, today);
  return daysUntilBilling >= 0 && daysUntilBilling <= days;
}

export function isExpiringSoon(
  expiresAt: string | Date | null | undefined,
  days = 30,
  today: Date = new Date()
): boolean {
  const daysUntilExpiration = getDaysUntilExpiration(expiresAt, today);
  return daysUntilExpiration !== null && daysUntilExpiration >= 0 && daysUntilExpiration <= days;
}

export function formatBillingCycle(cycle: BillingCycle): string {
  const labels: Record<BillingCycle, string> = {
    free: "Free",
    weekly: "Weekly",
    monthly: "Monthly",
    quarterly: "Quarterly",
    yearly: "Yearly"
  };

  return labels[cycle];
}

export function formatCurrencyAmount(
  amount: number,
  currency: string,
  locale: string = "en"
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2
  }).format(amount);
}
