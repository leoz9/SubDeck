import { formatCurrencyAmount } from "@/lib/billing";
import { getLocale } from "@/lib/i18n.server";
import type { CurrencyAmount } from "@/lib/dashboard";

export async function CurrencyAmounts({ amounts }: { amounts: CurrencyAmount[] }) {
  const locale = await getLocale();

  if (amounts.length === 0) {
    return <span>{formatCurrencyAmount(0, "CNY", locale)}</span>;
  }

  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {amounts.map((item) => (
        <span key={item.currency}>
          {formatCurrencyAmount(item.amount, item.currency, locale)}
        </span>
      ))}
    </span>
  );
}
