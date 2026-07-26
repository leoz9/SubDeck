# SubDeck OS26 Billing Expansion Design

## Goal

Upgrade SubDeck from a basic subscription tracker into an OS 26 inspired personal subscription cockpit that supports free plans, monthly/yearly plans, bundle subscriptions, subscription channels, tags, exchange-rate conversion, cumulative totals, and expiration warnings.

## Visual Direction

Use the approved A+B responsive direction:

- Phone below `768px`: iPhone-first layout with content-first dashboard, floating Liquid Glass bottom navigation, and a centered add action.
- Tablet from `768px` to `1180px`: compact Liquid Glass icon rail with two-column content.
- Desktop above `1180px`: macOS Tahoe style inset Liquid Glass sidebar, floating top toolbar, and denser dashboard grids.

Liquid Glass is reserved for navigation, top controls, search, primary actions, and selected summary surfaces. Content rows and tables stay legible and mostly opaque. Avoid glass-on-glass stacking.

## Subscription Model

Keep the existing `subscriptions` table and add fields instead of replacing it:

- `billing_model`: `free`, `standard`, or `bundle`.
- `subscription_channel`: where the subscription was bought, such as App Store, Google Play, Stripe, direct website, Alipay, WeChat Pay, or reseller.
- `tags`: `text[]` for flexible labels independent from the primary category.
- `expires_at`: optional date for free trials, annual access, bundle seats, or prepaid plans.
- `price_lines`: `jsonb` array for bundle components.

The existing `amount`, `currency`, and `billing_cycle` remain the primary price line for standard subscriptions and as a backward-compatible display fallback.

`price_lines` items:

```ts
type PriceLine = {
  id: string;
  label: string;
  amount: number;
  currency: string;
  billing_cycle: "free" | "weekly" | "monthly" | "quarterly" | "yearly";
  channel?: string | null;
};
```

Rules:

- `free` subscriptions cost `0`.
- `standard` subscriptions calculate from the primary price line.
- `bundle` subscriptions calculate from every valid `price_lines` item.
- Multiple currencies are kept grouped and can also be converted into the profile default currency when exchange rates are available.

## Exchange Rates

Use Frankfurter (`https://api.frankfurter.dev/v2/rates`) as the default exchange-rate source. It is public, requires no API key, and supports latest rates. The app fetches rates server-side, revalidates daily, and degrades gracefully by showing grouped native-currency totals if the request fails.

Conversion uses the profile default currency as the base. For a rate response with `base = CNY`, converting `USD` to `CNY` uses `amount / rates.USD`.

## Dashboard Metrics

Add:

- `convertedMonthlySpend`: monthly total in the user's default currency.
- `convertedYearlySpend`: yearly total in the user's default currency.
- `expiringSoonCount`: active subscriptions with `expires_at` within 30 days.
- `expiringSoon`: sorted list of those subscriptions.
- `tagBreakdown`: monthly spend grouped by tag and currency.

Keep:

- Native-currency monthly and yearly grouped totals.
- Due soon based on `next_billing_date`.
- Upcoming renewals.
- Category spend.
- Most expensive subscriptions.

## Forms And Lists

Subscription forms add controls for:

- Billing model.
- Optional zero-cost free plan.
- Subscription channel.
- Tags as comma-separated input.
- Expiration date.
- Bundle price lines as a compact editable block for the first version.

Subscription lists add columns or compact badges for:

- Billing model.
- Channel.
- Tags.
- Expiration state.

## Testing

Add tests for:

- Free subscriptions costing zero.
- Bundle subscriptions summing multiple price lines.
- Currency conversion to a base currency.
- Expiring-soon detection.
- Dashboard converted totals and tag breakdown.

Verification requires:

- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- `pnpm build`
- Local smoke test for dashboard, subscriptions, new/edit form, calendar, settings.
