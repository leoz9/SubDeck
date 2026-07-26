import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SubscriptionLogo } from "@/components/subscription-logo";
import { formatCurrencyAmount } from "@/lib/billing";
import type { TopExpensiveSubscription } from "@/lib/dashboard";

export function TopExpensiveList({ items }: { items: TopExpensiveSubscription[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Most Expensive</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            No active subscriptions yet.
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
                    <p className="text-xs text-muted-foreground">{item.subscription.category}</p>
                  </div>
                </div>
                <p className="shrink-0 text-sm font-medium">
                  {formatCurrencyAmount(item.monthlyCost, item.currency)}/mo
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
