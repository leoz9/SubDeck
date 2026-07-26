import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SubscriptionLogo } from "@/components/subscription-logo";
import {
  formatCurrencyAmount,
  getDaysUntilBilling,
  getMonthlyCost,
  parseDateOnly
} from "@/lib/billing";
import { getServerT } from "@/lib/i18n.server";
import { translateEnum, type Locale, type Translator } from "@/lib/i18n";
import type { Subscription } from "@/types/database";

function formatMonthlyAmount(t: Translator, locale: Locale, subscription: Subscription) {
  if (subscription.billing_model === "free" || subscription.billing_cycle === "free") {
    return t("common.free");
  }

  return t("common.perMonthShort", {
    amount: formatCurrencyAmount(getMonthlyCost(subscription), subscription.currency, locale)
  });
}

function formatBillingDate(locale: Locale, value: string) {
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC"
  }).format(parseDateOnly(value));
}

export async function UpcomingList({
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
        <CardTitle>{t("dashboard.upcoming")}</CardTitle>
      </CardHeader>
      <CardContent>
        {subscriptions.length === 0 ? (
          <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            {t("list.noUpcoming")}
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
                        {formatBillingDate(locale, subscription.next_billing_date)} ·{" "}
                        {translateEnum(t, "cycle", subscription.billing_cycle)}
                        {subscription.subscription_channel
                          ? ` · ${translateEnum(t, "channel", subscription.subscription_channel)}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={days <= 7 ? "warning" : "secondary"}>
                      {days === 0 ? t("common.today") : t("common.days", { count: days })}
                    </Badge>
                    <span className="text-sm font-medium">
                      {formatMonthlyAmount(t, locale, subscription)}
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
