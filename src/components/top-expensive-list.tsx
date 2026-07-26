import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SubscriptionLogo } from "@/components/subscription-logo";
import { formatCurrencyAmount } from "@/lib/billing";
import { getServerT } from "@/lib/i18n.server";
import { translateEnum } from "@/lib/i18n";
import type { TopExpensiveSubscription } from "@/lib/dashboard";

export async function TopExpensiveList({ items }: { items: TopExpensiveSubscription[] }) {
  const { t, locale } = await getServerT();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("dashboard.expensive")}</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            {t("list.noActive")}
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item, index) => (
              <div
                key={item.subscription.id}
                className="glass-row flex items-center justify-between gap-4 rounded-[1.35rem] p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative shrink-0">
                    <SubscriptionLogo
                      name={item.subscription.name}
                      websiteUrl={item.subscription.website_url}
                      size="sm"
                    />
                    <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-foreground text-[9px] font-semibold text-background shadow-sm">
                      {index + 1}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.subscription.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {translateEnum(t, "category", item.subscription.category)}
                    </p>
                  </div>
                </div>
                <p className="shrink-0 text-sm font-medium">
                  {t("common.perMonthShort", {
                    amount: formatCurrencyAmount(item.monthlyCost, item.currency, locale)
                  })}
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
