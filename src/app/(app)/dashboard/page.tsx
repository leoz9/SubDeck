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
import { getServerT } from "@/lib/i18n.server";

export async function generateMetadata() {
  const { t } = await getServerT();
  return { title: t("dashboard.title") };
}

export default async function DashboardPage() {
  const { t } = await getServerT();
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
  const name = profile.display_name ?? t("dashboard.greetingFallback");

  return (
    <div>
      <PageHeader
        title={<Greeting name={name} />}
        description={t("dashboard.activeSummary", { count: metrics.activeCount })}
        action={
          <Button asChild>
            <Link href="/subscriptions/new">
              <Plus className="size-4" />
              {t("subscriptions.add")}
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DashboardStatCard
          className="md:col-span-2 xl:col-span-2"
          title={t("dashboard.monthly")}
          value={metrics.convertedMonthlySpend.amount > 0 ? (
            <CurrencyAmounts amounts={[metrics.convertedMonthlySpend]} />
          ) : (
            <CurrencyAmounts amounts={metrics.monthlySpendByCurrency} />
          )}
          detail={
            exchangeRates
              ? t("dashboard.convertedRates")
              : t("dashboard.groupedByCurrency")
          }
          icon={WalletCards}
          featured
        />
        <DashboardStatCard
          title={t("dashboard.yearly")}
          value={metrics.convertedYearlySpend.amount > 0 ? (
            <CurrencyAmounts amounts={[metrics.convertedYearlySpend]} />
          ) : (
            <CurrencyAmounts amounts={metrics.yearlySpendByCurrency} />
          )}
          detail={t("dashboard.yearlyDetail")}
          icon={TrendingUp}
        />
        <DashboardStatCard
          title={t("dashboard.active")}
          value={metrics.activeCount}
          detail={t("dashboard.activeDetail")}
          icon={CreditCard}
        />
        <DashboardStatCard
          title={t("dashboard.dueSoonTitle")}
          value={`${metrics.dueSoonCount} / ${metrics.expiringSoonCount}`}
          detail={t("dashboard.dueSoonDetail")}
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
