"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrencyAmount } from "@/lib/billing";
import type { CategoryAmount } from "@/lib/dashboard";

export function CategoryChart({ data }: { data: CategoryAmount[] }) {
  const chartData = data.map((item) => ({
    name: `${item.category} (${item.currency})`,
    amount: item.amount,
    currency: item.currency
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Category Spend</CardTitle>
      </CardHeader>
      <CardContent>
        {chartData.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
            Add subscriptions to see category spend.
          </div>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value, _name, item) =>
                    formatCurrencyAmount(Number(value), String(item.payload.currency))
                  }
                  cursor={{ fill: "hsl(var(--muted))" }}
                />
                <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
