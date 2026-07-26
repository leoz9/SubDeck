import { CalendarClock } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { SubscriptionLogo } from "@/components/subscription-logo";
import {
  formatBillingCycle,
  formatCurrencyAmount,
  getDaysUntilBilling,
  getDaysUntilExpiration,
  getMonthlyCost
} from "@/lib/billing";
import type { Subscription } from "@/types/database";

export function SubscriptionCard({
  subscription,
  today = new Date()
}: {
  subscription: Subscription;
  today?: Date;
}) {
  const days = getDaysUntilBilling(subscription.next_billing_date, today);
  const expirationDays = getDaysUntilExpiration(subscription.expires_at, today);
  const amountLabel =
    subscription.billing_model === "free" || subscription.billing_cycle === "free"
      ? "Free"
      : `${formatCurrencyAmount(getMonthlyCost(subscription), subscription.currency)} / month`;

  return (
    <Link
      href={`/subscriptions/${subscription.id}/edit`}
      className="glass-row block rounded-[1.5rem] p-4 transition-transform hover:-translate-y-0.5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <SubscriptionLogo
            name={subscription.name}
            websiteUrl={subscription.website_url}
            size="md"
          />
          <div className="min-w-0">
            <p className="truncate font-medium">{subscription.name}</p>
            <p className="mt-1 truncate text-sm text-muted-foreground">
              {amountLabel} · {formatBillingCycle(subscription.billing_cycle)}
            </p>
          </div>
        </div>
        <Badge variant="secondary">{subscription.category}</Badge>
      </div>
      {subscription.tags.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1">
          {subscription.tags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
        </div>
      ) : null}
      <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
        <CalendarClock className="size-4" />
        <span>
          Next billing: {days === 0 ? "today" : days > 0 ? `in ${days} days` : `${Math.abs(days)} days ago`}
        </span>
      </div>
      {expirationDays !== null ? (
        <div className="mt-2 text-sm text-muted-foreground">
          Expires: {expirationDays === 0 ? "today" : expirationDays > 0 ? `in ${expirationDays} days` : `${Math.abs(expirationDays)} days ago`}
        </div>
      ) : null}
    </Link>
  );
}
