import { addMonths, endOfMonth, format, isWithinInterval, startOfMonth } from "date-fns";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { CalendarMonthGrid } from "@/components/calendar-month-grid";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatBillingCycle,
  formatCurrencyAmount,
  getMonthlyCost,
  parseDateOnly
} from "@/lib/billing";
import { getSubscriptions } from "@/lib/data";
import type { Subscription } from "@/types/database";

function subscriptionsForMonth(subscriptions: Subscription[], month: Date) {
  const interval = {
    start: startOfMonth(month),
    end: endOfMonth(month)
  };

  return subscriptions
    .filter((subscription) => subscription.status === "active")
    .filter((subscription) =>
      isWithinInterval(parseDateOnly(subscription.next_billing_date), interval)
    )
    .sort((a, b) => a.next_billing_date.localeCompare(b.next_billing_date));
}

function groupByDate(subscriptions: Subscription[]) {
  return subscriptions.reduce<Record<string, Subscription[]>>((groups, subscription) => {
    groups[subscription.next_billing_date] ??= [];
    groups[subscription.next_billing_date].push(subscription);
    return groups;
  }, {});
}

function TimelineSection({
  title,
  subscriptions
}: {
  title: string;
  subscriptions: Subscription[];
}) {
  const grouped = groupByDate(subscriptions);
  const dates = Object.keys(grouped).sort();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {dates.length === 0 ? (
          <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
            No billing dates in this period.
          </div>
        ) : (
          <div className="space-y-6">
            {dates.map((date) => (
              <div key={date} className="grid gap-3 border-l pl-4">
                <div className="flex items-center gap-2">
                  <CalendarDays className="size-4 text-primary" />
                  <h2 className="text-sm font-semibold">
                    {format(parseDateOnly(date), "MMMM d")}
                  </h2>
                </div>
                <div className="space-y-2">
                  {grouped[date].map((subscription) => (
                    <Link
                      key={subscription.id}
                      href={`/subscriptions/${subscription.id}/edit`}
                      className="flex flex-col gap-2 rounded-md border bg-background p-3 transition-colors hover:bg-accent/50 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="font-medium">{subscription.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatBillingCycle(subscription.billing_cycle)} ·{" "}
                          {subscription.payment_method ?? "No payment method"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{subscription.category}</Badge>
                        <span className="text-sm font-medium">
                          {subscription.billing_model === "free" ||
                          subscription.billing_cycle === "free"
                            ? "Free"
                            : `${formatCurrencyAmount(
                                getMonthlyCost(subscription),
                                subscription.currency
                              )}/mo`}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export const metadata = {
  title: "Billing Calendar"
};

export default async function CalendarPage() {
  const subscriptions = await getSubscriptions();
  const today = new Date();
  const thisMonth = subscriptionsForMonth(subscriptions, today);
  const nextMonthDate = addMonths(today, 1);
  const nextMonth = subscriptionsForMonth(subscriptions, nextMonthDate);

  return (
    <div>
      <PageHeader
        title="Billing Calendar"
        description="Month grid and timeline view for this month and next month."
      />
      <div className="mb-6">
        <CalendarMonthGrid month={today} subscriptions={subscriptions} />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <TimelineSection title={format(today, "MMMM yyyy")} subscriptions={thisMonth} />
        <TimelineSection title={format(nextMonthDate, "MMMM yyyy")} subscriptions={nextMonth} />
      </div>
    </div>
  );
}
