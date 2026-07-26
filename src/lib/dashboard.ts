import {
  convertCurrencyAmount,
  getCostsByCurrency,
  getDaysUntilBilling,
  getDaysUntilExpiration,
  getMonthlyCost,
  roundMoney,
  type ExchangeRateTable
} from "./billing";
import type { Subscription } from "@/types/database";

export type CurrencyAmount = {
  currency: string;
  amount: number;
};

export type CategoryAmount = {
  category: string;
  currency: string;
  amount: number;
};

export type TagAmount = {
  tag: string;
  currency: string;
  amount: number;
};

export type TopExpensiveSubscription = {
  subscription: Subscription;
  monthlyCost: number;
  currency: string;
};

export type DashboardMetrics = {
  activeCount: number;
  dueSoonCount: number;
  expiringSoonCount: number;
  monthlySpendByCurrency: CurrencyAmount[];
  yearlySpendByCurrency: CurrencyAmount[];
  convertedMonthlySpend: CurrencyAmount;
  convertedYearlySpend: CurrencyAmount;
  upcoming: Subscription[];
  expiringSoon: Subscription[];
  topExpensive: TopExpensiveSubscription[];
  categoryBreakdown: CategoryAmount[];
  tagBreakdown: TagAmount[];
};

export type DashboardMetricsOptions = {
  baseCurrency?: string;
  exchangeRates?: ExchangeRateTable | null;
};

function addToMap(map: Map<string, number>, key: string, amount: number): void {
  map.set(key, roundMoney((map.get(key) ?? 0) + amount));
}

function currencyMapToList(map: Map<string, number>): CurrencyAmount[] {
  return Array.from(map.entries())
    .map(([currency, amount]) => ({ currency, amount: roundMoney(amount) }))
    .sort((a, b) => a.currency.localeCompare(b.currency));
}

function categoryKey(category: string, currency: string): string {
  return `${category}\u0000${currency}`;
}

function tagKey(tag: string, currency: string): string {
  return `${tag}\u0000${currency}`;
}

function convertAmountsToBase(
  amounts: CurrencyAmount[],
  baseCurrency: string,
  exchangeRates?: ExchangeRateTable | null
): CurrencyAmount {
  if (!exchangeRates) {
    return { currency: baseCurrency, amount: 0 };
  }

  const amount = amounts.reduce((total, item) => {
    const converted = convertCurrencyAmount(item.amount, item.currency, exchangeRates);
    return Number.isFinite(converted) ? total + converted : total;
  }, 0);

  return { currency: baseCurrency, amount: roundMoney(amount) };
}

export function getDashboardMetrics(
  subscriptions: Subscription[],
  today: Date = new Date(),
  options: DashboardMetricsOptions = {}
): DashboardMetrics {
  const activeSubscriptions = subscriptions.filter(
    (subscription) => subscription.status === "active"
  );
  const baseCurrency = (options.baseCurrency ?? "CNY").toUpperCase();
  const monthlySpend = new Map<string, number>();
  const yearlySpend = new Map<string, number>();
  const categorySpend = new Map<string, number>();
  const tagSpend = new Map<string, number>();

  for (const subscription of activeSubscriptions) {
    const monthlyCosts = getCostsByCurrency(subscription, "monthly");
    const yearlyCosts = getCostsByCurrency(subscription, "yearly");
    const tags = subscription.tags.length > 0 ? subscription.tags : ["Untagged"];

    for (const cost of monthlyCosts) {
      addToMap(monthlySpend, cost.currency, cost.amount);
      addToMap(categorySpend, categoryKey(subscription.category, cost.currency), cost.amount);

      for (const tag of tags) {
        addToMap(tagSpend, tagKey(tag, cost.currency), cost.amount);
      }
    }

    for (const cost of yearlyCosts) {
      addToMap(yearlySpend, cost.currency, cost.amount);
    }
  }

  const monthlySpendByCurrency = currencyMapToList(monthlySpend);
  const yearlySpendByCurrency = currencyMapToList(yearlySpend);

  const upcoming = activeSubscriptions
    .filter((subscription) => getDaysUntilBilling(subscription.next_billing_date, today) >= 0)
    .sort((a, b) => a.next_billing_date.localeCompare(b.next_billing_date))
    .slice(0, 10);

  const expiringSoon = activeSubscriptions
    .filter((subscription) => {
      const daysUntilExpiration = getDaysUntilExpiration(subscription.expires_at, today);
      return daysUntilExpiration !== null && daysUntilExpiration >= 0 && daysUntilExpiration <= 30;
    })
    .sort((a, b) => {
      const aDays = getDaysUntilExpiration(a.expires_at, today) ?? Number.MAX_SAFE_INTEGER;
      const bDays = getDaysUntilExpiration(b.expires_at, today) ?? Number.MAX_SAFE_INTEGER;
      return aDays - bDays || a.name.localeCompare(b.name);
    })
    .slice(0, 10);

  const topExpensive = activeSubscriptions
    .map((subscription) => {
      const converted = options.exchangeRates
        ? convertAmountsToBase(
            getCostsByCurrency(subscription, "monthly"),
            baseCurrency,
            options.exchangeRates
          )
        : null;

      return {
        subscription,
        monthlyCost: converted?.amount ?? getMonthlyCost(subscription),
        currency: converted?.currency ?? subscription.currency
      };
    })
    .sort((a, b) => b.monthlyCost - a.monthlyCost)
    .slice(0, 5);

  const categoryBreakdown = Array.from(categorySpend.entries())
    .map(([key, amount]) => {
      const [category, currency] = key.split("\u0000");
      return { category, currency, amount: roundMoney(amount) };
    })
    .sort(
      (a, b) =>
        a.currency.localeCompare(b.currency) ||
        b.amount - a.amount ||
        a.category.localeCompare(b.category)
    );

  const tagBreakdown = Array.from(tagSpend.entries())
    .map(([key, amount]) => {
      const [tag, currency] = key.split("\u0000");
      return { tag, currency, amount: roundMoney(amount) };
    })
    .sort(
      (a, b) =>
        b.amount - a.amount ||
        a.currency.localeCompare(b.currency) ||
        a.tag.localeCompare(b.tag)
    );

  return {
    activeCount: activeSubscriptions.length,
    dueSoonCount: activeSubscriptions.filter((subscription) => {
      const daysUntilBilling = getDaysUntilBilling(subscription.next_billing_date, today);
      return daysUntilBilling >= 0 && daysUntilBilling <= 7;
    }).length,
    expiringSoonCount: expiringSoon.length,
    monthlySpendByCurrency,
    yearlySpendByCurrency,
    convertedMonthlySpend: convertAmountsToBase(
      monthlySpendByCurrency,
      baseCurrency,
      options.exchangeRates
    ),
    convertedYearlySpend: convertAmountsToBase(
      yearlySpendByCurrency,
      baseCurrency,
      options.exchangeRates
    ),
    upcoming,
    expiringSoon,
    topExpensive,
    categoryBreakdown,
    tagBreakdown
  };
}
