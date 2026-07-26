import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SubscriptionLogo } from "@/components/subscription-logo";
import { getDaysUntilExpiration, parseDateOnly } from "@/lib/billing";
import { getServerT } from "@/lib/i18n.server";
import { translateEnum, type Locale } from "@/lib/i18n";
import type { Subscription } from "@/types/database";

function formatExpirationDate(locale: Locale, value: string) {
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC"
  }).format(parseDateOnly(value));
}

export async function ExpiringList({
  subscriptions,
  today = new Date()
}: {
  subscriptions: Subscription[];
  today?: Date;
}) {
  const { t, locale } = await getServerT();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("dashboard.expiring")}</CardTitle>
      </CardHeader>
      <CardContent>
        {subscriptions.length === 0 ? (
          <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            {t("list.noExpiring")}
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
                          ? formatExpirationDate(locale, subscription.expires_at)
                          : t("list.noExpiration")}
                        {subscription.subscription_channel
                          ? ` · ${translateEnum(t, "channel", subscription.subscription_channel)}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <Badge variant={days <= 7 ? "warning" : "secondary"}>
                    <AlertTriangle className="mr-1 size-3" />
                    {days === 0 ? t("common.today") : t("common.days", { count: days })}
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
