"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { navigation } from "@/components/app-sidebar";
import { useI18n } from "@/components/locale-provider";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const mobileNavigation = [
    navigation[0],
    navigation[1],
    { href: "/subscriptions/new", labelKey: "nav.add" as const, icon: Plus, primary: true },
    navigation[2],
    navigation[3]
  ];

  return (
    <nav className="safe-bottom-pad liquid-glass fixed inset-x-3 bottom-3 z-40 mx-auto grid max-w-lg grid-cols-5 gap-1 rounded-full p-2 md:hidden">
      {mobileNavigation.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 flex-col items-center justify-center gap-1 rounded-full px-2 py-2 text-[10px] text-muted-foreground transition-colors",
              active && "bg-primary/[0.15] text-primary",
              "primary" in item && item.primary && "min-h-12 -translate-y-3 bg-foreground text-background shadow-glass"
            )}
          >
            <Icon className="size-4" />
            <span>{t(item.labelKey)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
