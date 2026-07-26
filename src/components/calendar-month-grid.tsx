import Link from "next/link";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  dateToDateOnly,
  formatCurrencyAmount,
  getMonthlyCost,
  parseDateOnly
} from "@/lib/billing";
import type { Subscription } from "@/types/database";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MAX_VISIBLE_PER_DAY = 3;

type DayCell = {
  dateOnly: string;
  dayOfMonth: number;
  inMonth: boolean;
};

function buildMonthCells(month: Date): DayCell[] {
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const firstOfMonth = new Date(Date.UTC(year, monthIndex, 1));
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  // Monday-first offset for the leading days of the previous month.
  const leadingDays = (firstOfMonth.getUTCDay() + 6) % 7;
  const totalCells = Math.ceil((leadingDays + daysInMonth) / 7) * 7;

  return Array.from({ length: totalCells }, (_, index) => {
    const date = new Date(Date.UTC(year, monthIndex, index - leadingDays + 1));
    return {
      dateOnly: dateToDateOnly(date),
      dayOfMonth: date.getUTCDate(),
      inMonth: date.getUTCMonth() === monthIndex
    };
  });
}

function formatChipAmount(subscription: Subscription) {
  if (subscription.billing_model === "free" || subscription.billing_cycle === "free") {
    return "Free";
  }

  return formatCurrencyAmount(getMonthlyCost(subscription), subscription.currency);
}

export function CalendarMonthGrid({
  month,
  subscriptions
}: {
  month: Date;
  subscriptions: Subscription[];
}) {
  const cells = buildMonthCells(parseDateOnly(month));
  const todayOnly = dateToDateOnly(parseDateOnly(new Date()));

  const byDate = new Map<string, Subscription[]>();
  for (const subscription of subscriptions) {
    if (subscription.status !== "active") {
      continue;
    }
    const list = byDate.get(subscription.next_billing_date) ?? [];
    list.push(subscription);
    byDate.set(subscription.next_billing_date, list);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{format(parseDateOnly(month), "MMMM yyyy")}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
          {WEEKDAY_LABELS.map((label) => (
            <div key={label} className="pb-2">
              {label}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell) => {
            const renewals = byDate.get(cell.dateOnly) ?? [];
            const isToday = cell.dateOnly === todayOnly;

            return (
              <div
                key={cell.dateOnly}
                className={`min-h-16 rounded-lg border p-1 sm:min-h-20 sm:p-1.5 ${
                  cell.inMonth ? "bg-background" : "border-transparent opacity-40"
                }`}
              >
                <span
                  className={`inline-flex size-5 items-center justify-center rounded-full text-xs ${
                    isToday
                      ? "bg-primary font-semibold text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {cell.dayOfMonth}
                </span>
                {renewals.length > 0 ? (
                  <div className="mt-1 space-y-1">
                    <div className="hidden sm:block sm:space-y-1">
                      {renewals.slice(0, MAX_VISIBLE_PER_DAY).map((subscription) => (
                        <Link
                          key={subscription.id}
                          href={`/subscriptions/${subscription.id}/edit`}
                          title={`${subscription.name} · ${formatChipAmount(subscription)}/mo`}
                          className="block truncate rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium leading-tight text-primary transition-colors hover:bg-primary/20"
                        >
                          {subscription.name}
                        </Link>
                      ))}
                      {renewals.length > MAX_VISIBLE_PER_DAY ? (
                        <p className="px-1 text-[10px] text-muted-foreground">
                          +{renewals.length - MAX_VISIBLE_PER_DAY} more
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-0.5 sm:hidden" aria-hidden>
                      {renewals.slice(0, 4).map((subscription) => (
                        <span
                          key={subscription.id}
                          className="size-1.5 rounded-full bg-primary"
                        />
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
