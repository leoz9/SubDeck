import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function DashboardStatCard({
  title,
  value,
  detail,
  icon: Icon,
  className,
  featured = false
}: {
  title: string;
  value: React.ReactNode;
  detail?: string;
  icon: LucideIcon;
  className?: string;
  featured?: boolean;
}) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className="glass-row flex size-9 items-center justify-center rounded-full">
          <Icon className="size-4 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent>
        <div className={cn("font-semibold tracking-normal", featured ? "text-4xl sm:text-5xl" : "text-2xl")}>
          {value}
        </div>
        {detail ? <p className="mt-1 text-xs text-muted-foreground">{detail}</p> : null}
      </CardContent>
    </Card>
  );
}
