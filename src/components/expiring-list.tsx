import { format } from "date-fns";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SubscriptionLogo } from "@/components/subscription-logo";
import { getDaysUntilExpiration, parseDateOnly } from "@/lib/billing";
import type { Subscription } from "@/types/database";

export function ExpiringList({
  subscriptions,
  today = new Date()
}: {
  subscriptions: Subscription[];
  today?: Date;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Expiring Soon</CardTitle>
      </CardHeader>
      <CardContent>
        {subscriptions.length === 0 ? (
          <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            No subscriptions expire in the next 30 days.
          </div>
        ) : (
          <div className="space-y-3">
            {subscriptions.map((subscription) => {
              const days = getDaysUntilExpiration(subscription.expires_at, today) ?? 0;

              return (
                <div
                  key={subscription.id}
                  className="glass-row flex items-center justify-between gap-3 rounded-[1.35rem] p-3"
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
                        {subscription.expires_at
                          ? format(parseDateOnly(subscription.expires_at), "MMM d, yyyy")
                          : "No expiration date"}
                        {subscription.subscription_channel
                          ? ` · ${subscription.subscription_channel}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <Badge variant={days <= 7 ? "warning" : "secondary"}>
                    <AlertTriangle className="mr-1 size-3" />
                    {days === 0 ? "Today" : `${days} days`}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
