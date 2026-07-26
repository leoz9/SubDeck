"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { deleteSubscription } from "@/actions/subscriptions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/components/locale-provider";
import { SubscriptionLogo } from "@/components/subscription-logo";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { categories, subscriptionStatuses } from "@/lib/constants";
import {
  formatCurrencyAmount,
  getCostsByCurrency,
  getDaysUntilBilling,
  getMonthlyCost,
  parseDateOnly
} from "@/lib/billing";
import { translateEnum, type Locale, type Translator, type TranslationKey } from "@/lib/i18n";
import type { Subscription } from "@/types/database";

const sortOptions: { value: "next_billing" | "name" | "cost"; labelKey: TranslationKey }[] = [
  { value: "next_billing", labelKey: "subscriptions.nextBilling" },
  { value: "name", labelKey: "subscriptions.name" },
  { value: "cost", labelKey: "subscriptions.monthlyCost" }
];

type SortOption = (typeof sortOptions)[number]["value"];

function formatSubscriptionAmount(t: Translator, locale: Locale, subscription: Subscription) {
  if (subscription.billing_model === "free" || subscription.billing_cycle === "free") {
    return t("common.free");
  }

  const monthlyCost = getMonthlyCost(subscription);
  return t("common.perMonthShort", {
    amount: formatCurrencyAmount(monthlyCost, subscription.currency, locale)
  });
}

function getStatusVariant(status: Subscription["status"]) {
  return status === "active" ? "success" : status === "paused" ? "warning" : "destructive";
}

function formatDateOnly(locale: Locale, value: string) {
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC"
  }).format(parseDateOnly(value));
}

function describeDaysUntil(t: Translator, days: number) {
  if (days < 0) {
    return t("common.overdue", { count: -days });
  }
  if (days === 0) {
    return t("common.today");
  }
  if (days === 1) {
    return t("common.tomorrow");
  }
  return t("common.days", { count: days });
}

function NextBillingCell({
  subscription,
  dateClassName = ""
}: {
  subscription: Subscription;
  dateClassName?: string;
}) {
  const { t, locale } = useI18n();
  const isBillable =
    subscription.status === "active" &&
    subscription.billing_model !== "free" &&
    subscription.billing_cycle !== "free";
  const days = getDaysUntilBilling(subscription.next_billing_date);

  return (
    <div className="space-y-1">
      <p className={`whitespace-nowrap ${dateClassName}`}>
        {formatDateOnly(locale, subscription.next_billing_date)}
      </p>
      {isBillable ? (
        <p
          className={
            days < 0
              ? "text-xs font-medium text-destructive"
              : days <= 7
                ? "text-xs font-medium text-amber-600 dark:text-amber-400"
                : "text-xs text-muted-foreground"
          }
        >
          {describeDaysUntil(t, days)}
        </p>
      ) : null}
    </div>
  );
}

function formatMonthlyTotals(subscriptions: Subscription[], locale: Locale) {
  const totals = new Map<string, number>();

  for (const subscription of subscriptions) {
    if (subscription.status !== "active") {
      continue;
    }
    for (const item of getCostsByCurrency(subscription, "monthly")) {
      if (item.amount > 0) {
        totals.set(item.currency, (totals.get(item.currency) ?? 0) + item.amount);
      }
    }
  }

  if (totals.size === 0) {
    return null;
  }

  return Array.from(totals.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([currency, amount]) => formatCurrencyAmount(amount, currency, locale))
    .join(" + ");
}

function SubscriptionActions({ subscription }: { subscription: Subscription }) {
  const { t } = useI18n();

  return (
    <div className="flex justify-end gap-2">
      <Button asChild variant="ghost" size="icon" title={t("common.edit")}>
        <Link
          href={`/subscriptions/${subscription.id}/edit`}
          aria-label={t("a11y.editSubscription", { name: subscription.name })}
        >
          <Pencil className="size-4" />
        </Link>
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            title={t("common.delete")}
            aria-label={t("a11y.deleteSubscription", { name: subscription.name })}
          >
            <Trash2 className="size-4 text-destructive" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("table.deleteTitle", { name: subscription.name })}
            </AlertDialogTitle>
            <AlertDialogDescription>{t("table.deleteDescription")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <form action={deleteSubscription.bind(null, subscription.id)}>
              <AlertDialogAction type="submit" className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                {t("common.delete")}
              </AlertDialogAction>
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function SubscriptionTable({ subscriptions }: { subscriptions: Subscription[] }) {
  const { t, locale } = useI18n();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<SortOption>("next_billing");

  const hasActiveFilters = query.trim() !== "" || category !== "all" || status !== "all";

  const filtered = useMemo(() => {
    const list = subscriptions
      .filter((subscription) => {
        const normalizedQuery = query.trim().toLowerCase();

        if (!normalizedQuery) {
          return true;
        }

        return [
          subscription.name,
          subscription.category,
          subscription.subscription_channel ?? "",
          ...subscription.tags
        ]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery);
      })
      .filter((subscription) => category === "all" || subscription.category === category)
      .filter((subscription) => status === "all" || subscription.status === status);

    switch (sort) {
      case "name":
        return list.sort((a, b) => a.name.localeCompare(b.name));
      case "cost":
        return list.sort((a, b) => getMonthlyCost(b) - getMonthlyCost(a));
      default:
        return list.sort((a, b) => a.next_billing_date.localeCompare(b.next_billing_date));
    }
  }, [category, query, sort, status, subscriptions]);

  const monthlyTotals = useMemo(
    () => formatMonthlyTotals(filtered, locale),
    [filtered, locale]
  );

  const clearFilters = () => {
    setQuery("");
    setCategory("all");
    setStatus("all");
  };

  if (subscriptions.length === 0) {
    return (
      <div className="content-surface rounded-[1.75rem] p-12 text-center">
        <p className="text-lg font-semibold">{t("table.emptyTitle")}</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          {t("table.emptyDescription")}
        </p>
        <Button asChild className="mt-6">
          <Link href="/subscriptions/new">
            <Plus className="size-4" />
            {t("subscriptions.add")}
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="content-surface grid gap-3 rounded-[1.5rem] p-3 md:grid-cols-[1fr_170px_150px_170px]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-9"
            placeholder={t("subscriptions.search")}
            aria-label={t("subscriptions.search")}
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger aria-label={t("a11y.filterCategory")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("subscriptions.allCategories")}</SelectItem>
            {categories.map((item) => (
              <SelectItem key={item} value={item}>
                {translateEnum(t, "category", item)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger aria-label={t("a11y.filterStatus")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("subscriptions.allStatuses")}</SelectItem>
            {subscriptionStatuses.map((item) => (
              <SelectItem key={item} value={item}>
                {translateEnum(t, "status", item)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(value) => setSort(value as SortOption)}>
          <SelectTrigger aria-label={t("a11y.sortBy")}>
            <div className="flex items-center gap-2">
              <ArrowUpDown className="size-3.5 text-muted-foreground" />
              <SelectValue />
            </div>
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {t(option.labelKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-muted-foreground">
        <p>
          {filtered.length === subscriptions.length
            ? subscriptions.length === 1
              ? t("table.countSingular")
              : t("table.count", { count: subscriptions.length })
            : t("table.countFiltered", {
                shown: filtered.length,
                total: subscriptions.length
              })}
          {monthlyTotals ? ` · ${t("table.activeTotal", { total: monthlyTotals })}` : ""}
        </p>
        {hasActiveFilters ? (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            {t("table.clearFilters")}
          </Button>
        ) : null}
      </div>

      <div className="grid gap-3 lg:hidden">
        {filtered.length === 0 ? (
          <div className="glass-row rounded-[1.5rem] p-8 text-center text-sm text-muted-foreground">
            <p>{t("table.noMatch")}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
              {t("table.clearFilters")}
            </Button>
          </div>
        ) : (
          filtered.map((subscription) => (
            <div key={subscription.id} className="glass-row rounded-[1.65rem] p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <SubscriptionLogo
                    name={subscription.name}
                    websiteUrl={subscription.website_url}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{subscription.name}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {subscription.description ??
                        translateEnum(t, "cycle", subscription.billing_cycle)}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-semibold">{formatSubscriptionAmount(t, locale, subscription)}</p>
                  <div className="mt-1 text-xs">
                    <NextBillingCell
                      subscription={subscription}
                      dateClassName="text-muted-foreground"
                    />
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="secondary">
                  {translateEnum(t, "category", subscription.category)}
                </Badge>
                <Badge variant="outline">
                  {translateEnum(t, "billingModel", subscription.billing_model)}
                </Badge>
                {subscription.subscription_channel ? (
                  <Badge variant="outline">
                    {translateEnum(t, "channel", subscription.subscription_channel)}
                  </Badge>
                ) : null}
                <Badge variant={getStatusVariant(subscription.status)}>
                  {translateEnum(t, "status", subscription.status)}
                </Badge>
              </div>
              {subscription.tags.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1">
                  {subscription.tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              ) : null}
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/50 pt-2 dark:border-white/10">
                <span className="text-xs text-muted-foreground">
                  {t("table.expires")}{" "}
                  {subscription.expires_at ? formatDateOnly(locale, subscription.expires_at) : "—"}
                </span>
                <SubscriptionActions subscription={subscription} />
              </div>
            </div>
          ))
        )}
      </div>

      <div className="content-surface hidden overflow-hidden rounded-[1.75rem] lg:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("subscriptions.name")}</TableHead>
              <TableHead>{t("subscriptions.category")}</TableHead>
              <TableHead>{t("subscriptions.amount")}</TableHead>
              <TableHead>{t("table.model")}</TableHead>
              <TableHead>{t("subscriptions.nextBilling")}</TableHead>
              <TableHead>{t("table.channel")}</TableHead>
              <TableHead>{t("subscriptions.tags")}</TableHead>
              <TableHead>{t("table.expires")}</TableHead>
              <TableHead>{t("subscriptions.status")}</TableHead>
              <TableHead className="text-right">{t("table.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="h-32 text-center text-muted-foreground">
                  <p>{t("table.noMatch")}</p>
                  <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
                    {t("table.clearFilters")}
                  </Button>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((subscription) => (
                <TableRow key={subscription.id}>
                  <TableCell>
                    <div className="flex min-w-0 items-center gap-3">
                      <SubscriptionLogo
                        name={subscription.name}
                        websiteUrl={subscription.website_url}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{subscription.name}</p>
                        {subscription.description ? (
                          <p className="max-w-56 truncate text-xs text-muted-foreground">
                            {subscription.description}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {translateEnum(t, "category", subscription.category)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {formatSubscriptionAmount(t, locale, subscription)}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Badge variant="outline">
                        {translateEnum(t, "billingModel", subscription.billing_model)}
                      </Badge>
                      <p className="text-xs text-muted-foreground">
                        {translateEnum(t, "cycle", subscription.billing_cycle)}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <NextBillingCell subscription={subscription} />
                  </TableCell>
                  <TableCell>
                    {subscription.subscription_channel
                      ? translateEnum(t, "channel", subscription.subscription_channel)
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex max-w-48 flex-wrap gap-1">
                      {subscription.tags.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        subscription.tags.map((tag) => (
                          <Badge key={tag} variant="secondary">
                            {tag}
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {subscription.expires_at ? formatDateOnly(locale, subscription.expires_at) : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(subscription.status)}>
                      {translateEnum(t, "status", subscription.status)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <SubscriptionActions subscription={subscription} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
