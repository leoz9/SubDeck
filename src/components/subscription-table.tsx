"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ArrowUpDown, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { deleteSubscription } from "@/actions/subscriptions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  formatBillingCycle,
  formatCurrencyAmount,
  getCostsByCurrency,
  getDaysUntilBilling,
  getMonthlyCost,
  parseDateOnly
} from "@/lib/billing";
import type { Subscription } from "@/types/database";

const sortOptions = [
  { value: "next_billing", label: "Next billing" },
  { value: "name", label: "Name" },
  { value: "cost", label: "Monthly cost" }
] as const;

type SortOption = (typeof sortOptions)[number]["value"];

function formatSubscriptionAmount(subscription: Subscription) {
  if (subscription.billing_model === "free" || subscription.billing_cycle === "free") {
    return "Free";
  }

  const monthlyCost = getMonthlyCost(subscription);
  return `${formatCurrencyAmount(monthlyCost, subscription.currency)}/mo`;
}

function getStatusVariant(status: Subscription["status"]) {
  return status === "active" ? "success" : status === "paused" ? "warning" : "destructive";
}

function formatDateOnly(value: string) {
  return format(parseDateOnly(value), "MMM d, yyyy");
}

function describeDaysUntil(days: number) {
  if (days < 0) {
    return days === -1 ? "1 day overdue" : `${-days} days overdue`;
  }
  if (days === 0) {
    return "Today";
  }
  if (days === 1) {
    return "Tomorrow";
  }
  return `in ${days} days`;
}

function NextBillingCell({
  subscription,
  dateClassName = ""
}: {
  subscription: Subscription;
  dateClassName?: string;
}) {
  const isBillable =
    subscription.status === "active" &&
    subscription.billing_model !== "free" &&
    subscription.billing_cycle !== "free";
  const days = getDaysUntilBilling(subscription.next_billing_date);

  return (
    <div className="space-y-1">
      <p className={`whitespace-nowrap ${dateClassName}`}>
        {formatDateOnly(subscription.next_billing_date)}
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
          {describeDaysUntil(days)}
        </p>
      ) : null}
    </div>
  );
}

function formatMonthlyTotals(subscriptions: Subscription[]) {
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
    .map(([currency, amount]) => formatCurrencyAmount(amount, currency))
    .join(" + ");
}

function SubscriptionActions({ subscription }: { subscription: Subscription }) {
  return (
    <div className="flex justify-end gap-2">
      <Button asChild variant="ghost" size="icon" title="Edit">
        <Link
          href={`/subscriptions/${subscription.id}/edit`}
          aria-label={`Edit ${subscription.name}`}
        >
          <Pencil className="size-4" />
        </Link>
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            title="Delete"
            aria-label={`Delete ${subscription.name}`}
          >
            <Trash2 className="size-4 text-destructive" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {subscription.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the subscription and its reminder history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <form action={deleteSubscription.bind(null, subscription.id)}>
              <AlertDialogAction type="submit" className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Delete
              </AlertDialogAction>
            </form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function SubscriptionTable({ subscriptions }: { subscriptions: Subscription[] }) {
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

  const monthlyTotals = useMemo(() => formatMonthlyTotals(filtered), [filtered]);

  const clearFilters = () => {
    setQuery("");
    setCategory("all");
    setStatus("all");
  };

  if (subscriptions.length === 0) {
    return (
      <div className="content-surface rounded-[1.75rem] p-12 text-center">
        <p className="text-lg font-semibold">No subscriptions yet</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          Add your first subscription to start tracking spend, renewals, and reminders.
        </p>
        <Button asChild className="mt-6">
          <Link href="/subscriptions/new">
            <Plus className="size-4" />
            Add Subscription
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
            placeholder="Search subscriptions"
            aria-label="Search subscriptions"
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger aria-label="Filter by category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {subscriptionStatuses.map((item) => (
              <SelectItem key={item} value={item}>
                {item[0].toUpperCase() + item.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(value) => setSort(value as SortOption)}>
          <SelectTrigger aria-label="Sort by">
            <div className="flex items-center gap-2">
              <ArrowUpDown className="size-3.5 text-muted-foreground" />
              <SelectValue />
            </div>
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-muted-foreground">
        <p>
          {filtered.length === subscriptions.length
            ? `${subscriptions.length} subscription${subscriptions.length === 1 ? "" : "s"}`
            : `${filtered.length} of ${subscriptions.length} subscriptions`}
          {monthlyTotals ? ` · ≈ ${monthlyTotals}/mo active` : ""}
        </p>
        {hasActiveFilters ? (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        ) : null}
      </div>

      <div className="grid gap-3 lg:hidden">
        {filtered.length === 0 ? (
          <div className="glass-row rounded-[1.5rem] p-8 text-center text-sm text-muted-foreground">
            <p>No subscriptions match the current filters.</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
              Clear filters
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
                      {subscription.description ?? formatBillingCycle(subscription.billing_cycle)}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-semibold">{formatSubscriptionAmount(subscription)}</p>
                  <div className="mt-1 text-xs">
                    <NextBillingCell
                      subscription={subscription}
                      dateClassName="text-muted-foreground"
                    />
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{subscription.category}</Badge>
                <Badge variant="outline">{subscription.billing_model}</Badge>
                {subscription.subscription_channel ? (
                  <Badge variant="outline">{subscription.subscription_channel}</Badge>
                ) : null}
                <Badge variant={getStatusVariant(subscription.status)}>
                  {subscription.status}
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
                  Expires {subscription.expires_at ? formatDateOnly(subscription.expires_at) : "—"}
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
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Model</TableHead>
              <TableHead>Next Billing</TableHead>
              <TableHead>Channel</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead>Expires</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="h-32 text-center text-muted-foreground">
                  <p>No subscriptions match the current filters.</p>
                  <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
                    Clear filters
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
                    <Badge variant="secondary">{subscription.category}</Badge>
                  </TableCell>
                  <TableCell>
                    {formatSubscriptionAmount(subscription)}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Badge variant="outline">{subscription.billing_model}</Badge>
                      <p className="text-xs text-muted-foreground">
                        {formatBillingCycle(subscription.billing_cycle)}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <NextBillingCell subscription={subscription} />
                  </TableCell>
                  <TableCell>{subscription.subscription_channel ?? "—"}</TableCell>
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
                    {subscription.expires_at ? formatDateOnly(subscription.expires_at) : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(subscription.status)}>
                      {subscription.status}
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
