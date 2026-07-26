import Link from "next/link";
import { CalendarDays, CreditCard, LayoutDashboard, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/settings", label: "Settings", icon: Settings }
];

export function AppSidebar({ pathname }: { pathname: string }) {
  return (
    <aside className="liquid-glass hidden min-h-[calc(100vh-2rem)] w-20 shrink-0 flex-col rounded-[2rem] px-3 py-5 md:flex lg:min-h-[calc(100vh-2.5rem)] xl:w-72 xl:px-4">
      <Link href="/dashboard" className="mb-8 flex items-center justify-center gap-3 px-1 xl:justify-start xl:px-2">
        <div className="flex size-11 items-center justify-center rounded-full bg-primary/90 text-sm font-semibold text-primary-foreground shadow-sm">
          S
        </div>
        <div className="hidden xl:block">
          <p className="text-sm font-semibold">SubDeck</p>
          <p className="text-xs text-muted-foreground">Subscription ledger</p>
        </div>
      </Link>
      <nav className="space-y-2">
        {navigation.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-12 items-center justify-center gap-3 rounded-full px-3 text-sm text-muted-foreground transition-all hover:bg-white/[0.45] hover:text-foreground dark:hover:bg-white/10 xl:justify-start",
                active && "bg-primary/[0.15] text-primary shadow-sm dark:bg-primary/20"
              )}
              title={item.label}
            >
              <Icon className="size-4" />
              <span className="hidden xl:inline">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export { navigation };
