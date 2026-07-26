import { formatCurrencyAmount } from "@/lib/billing";
import type { CurrencyAmount } from "@/lib/dashboard";

export function CurrencyAmounts({ amounts }: { amounts: CurrencyAmount[] }) {
  if (amounts.length === 0) {
    return <span>{formatCurrencyAmount(0, "CNY")}</span>;
  }

  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {amounts.map((item) => (
        <span key={item.currency}>{formatCurrencyAmount(item.amount, item.currency)}</span>
      ))}
    </span>
  );
}
