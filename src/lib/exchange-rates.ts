import type { ExchangeRateTable } from "@/lib/billing";

const RATES_ENDPOINT = "https://api.frankfurter.dev/v2/rates";

type FrankfurterResponse = {
  base: string;
  date: string;
  rates: Record<string, number>;
};

type FrankfurterRow = {
  base: string;
  date: string;
  quote: string;
  rate: number;
};

type NextFetchInit = RequestInit & {
  next?: {
    revalidate?: number;
  };
};

export function normalizeFrankfurterResponse(
  data: FrankfurterResponse | FrankfurterRow[]
): ExchangeRateTable {
  if (Array.isArray(data)) {
    const first = data[0];

    return {
      base: first?.base.toUpperCase() ?? "CNY",
      date: first?.date ?? new Date().toISOString().slice(0, 10),
      rates: Object.fromEntries(
        data.map((row) => [row.quote.toUpperCase(), row.rate])
      )
    };
  }

  return {
    base: data.base.toUpperCase(),
    date: data.date,
    rates: Object.fromEntries(
      Object.entries(data.rates ?? {}).map(([currency, rate]) => [
        currency.toUpperCase(),
        rate
      ])
    )
  };
}

export async function fetchLatestExchangeRates(
  baseCurrency: string,
  currencies: string[]
): Promise<ExchangeRateTable | null> {
  const base = baseCurrency.toUpperCase();
  const quotes = Array.from(
    new Set(currencies.map((currency) => currency.toUpperCase()).filter((currency) => currency !== base))
  ).sort();

  if (quotes.length === 0) {
    return {
      base,
      date: new Date().toISOString().slice(0, 10),
      rates: {}
    };
  }

  const url = new URL(RATES_ENDPOINT);
  url.searchParams.set("base", base);
  url.searchParams.set("quotes", quotes.join(","));

  try {
    const requestInit: NextFetchInit = {
      next: {
        revalidate: 60 * 60 * 24
      }
    };
    const response = await fetch(url, requestInit);

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as FrankfurterResponse | FrankfurterRow[];

    return normalizeFrankfurterResponse(data);
  } catch {
    return null;
  }
}
