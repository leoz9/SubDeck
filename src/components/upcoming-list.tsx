import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SubscriptionLogo } from "@/components/subscription-logo";
import {
  formatBillingCycle,
  formatCurrencyAmount,
  getDaysUntilBilling,
  getMonthlyCost,
  parseDateOnly
} from "@/lib/billing";
import type { Subscription } from "@/types/database";

function formatMonthlyAmount(subscription: Subscription) {
  if (subscription.billing_model === "free" || subscription.billing_cycle === "free") {
    return "Free";
  }

  return `${formatCurrencyAmount(getMonthlyCost(subscription), subscription.currency)}/mo`;
}

export function UpcomingList({
  subscriptions,
  today = new Date()
}: {
  subscriptions: Subscription[];
  today?: Date;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Upcoming Renewals</CardTitle>
      </CardHeader>
      <CardContent>
        {subscriptions.length === 0 ? (
          <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            No upcoming renewals.
          </div>
        ) : (
          <div className="space-y-3">
            {subscriptions.map((subscription) => {
              const days = getDaysUntilBilling(subscription.next_billing_date, today);
              return (
                <div
                  key={subscription.id}
                  className="glass-row flex flex-col gap-3 rounded-[1.35rem] p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <SubscriptionLogo
                      name={subscription.name}
                      websiteUrl={subscription.website_url}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{subscription.name}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        {format(parseDateOnly(subscription.next_billing_date), "MMM d, yyyy")} ·{" "}
                        {formatBillingCycle(subscription.billing_cycle)}
                        {subscription.subscription_channel ? ` · ${subscription.subscription_channel}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={days <= 7 ? "warning" : "secondary"}>
                      {days === 0 ? "Today" : `${days} days`}
                    </Badge>
                    <span className="text-sm font-medium">
                      {formatMonthlyAmount(subscription)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
