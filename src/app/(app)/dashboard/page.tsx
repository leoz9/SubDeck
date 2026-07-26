import Link from "next/link";
import { CalendarClock, CreditCard, Plus, TrendingUp, WalletCards } from "lucide-react";
import { CategoryChart } from "@/components/category-chart";
import { CurrencyAmounts } from "@/components/currency-amounts";
import { DashboardStatCard } from "@/components/dashboard-stat-card";
import { Greeting } from "@/components/greeting";
import { ExpiringList } from "@/components/expiring-list";
import { PageHeader } from "@/components/page-header";
import { TopExpensiveList } from "@/components/top-expensive-list";
import { UpcomingList } from "@/components/upcoming-list";
import { Button } from "@/components/ui/button";
import { getDashboardMetrics } from "@/lib/dashboard";
import { getProfile, getSubscriptions } from "@/lib/data";
import { fetchLatestExchangeRates } from "@/lib/exchange-rates";

export const metadata = {
  title: "Dashboard"
};

export default async function DashboardPage() {
  const [profile, subscriptions] = await Promise.all([
    getProfile(),
    getSubscriptions()
  ]);
  const exchangeRates = await fetchLatestExchangeRates(
    profile.default_currency,
    subscriptions.flatMap((subscription) => [
      subscription.currency,
      ...subscription.price_lines.map((line) => line.currency)
    ])
  );
  const metrics = getDashboardMetrics(subscriptions, new Date(), {
    baseCurrency: profile.default_currency,
    exchangeRates
  });
  const name = profile.display_name ?? "there";

  return (
    <div>
      <PageHeader
        title={<Greeting name={name} />}
        description={`${metrics.activeCount} active subscriptions in your deck.`}
        action={
          <Button asChild>
            <Link href="/subscriptions/new">
              <Plus className="size-4" />
              Add Subscription
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DashboardStatCard
          className="md:col-span-2 xl:col-span-2"
          title="Monthly Spend"
          value={metrics.convertedMonthlySpend.amount > 0 ? (
            <CurrencyAmounts amounts={[metrics.convertedMonthlySpend]} />
          ) : (
            <CurrencyAmounts amounts={metrics.monthlySpendByCurrency} />
          )}
          detail={exchangeRates ? "Converted with latest rates" : "Grouped by currency"}
          icon={WalletCards}
          featured
        />
        <DashboardStatCard
          title="Yearly Spend"
          value={metrics.convertedYearlySpend.amount > 0 ? (
            <CurrencyAmounts amounts={[metrics.convertedYearlySpend]} />
          ) : (
            <CurrencyAmounts amounts={metrics.yearlySpendByCurrency} />
          )}
          detail="Annualized cumulative estimate"
          icon={TrendingUp}
        />
        <DashboardStatCard
          title="Active Subscriptions"
          value={metrics.activeCount}
          detail="Paused and cancelled excluded"
          icon={CreditCard}
        />
        <DashboardStatCard
          title="Due Soon"
          value={`${metrics.dueSoonCount} / ${metrics.expiringSoonCount}`}
          detail="Renewing / expiring soon"
          icon={CalendarClock}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <UpcomingList subscriptions={metrics.upcoming} />
        <ExpiringList subscriptions={metrics.expiringSoon} />
        <TopExpensiveList items={metrics.topExpensive} />
      </div>

      <div className="mt-6">
        <CategoryChart data={metrics.categoryBreakdown} />
      </div>
    </div>
  );
}
