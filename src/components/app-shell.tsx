"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { useI18n } from "@/components/locale-provider";
import { MobileNav } from "@/components/mobile-nav";
import { RouteToast } from "@/components/route-toast";
import { SmartEntryDialog } from "@/components/smart-entry-dialog";
import { SmartEntryProvider } from "@/components/smart-entry-provider";
import { TopNav } from "@/components/top-nav";

export function AppShell({
  children,
  email
}: {
  children: React.ReactNode;
  email?: string | null;
}) {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <SmartEntryProvider>
      <div className="min-h-screen">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          {t("a11y.skipToContent")}
        </a>
        <Suspense>
          <RouteToast />
        </Suspense>
        <div className="mx-auto flex min-h-screen w-full max-w-[1680px] gap-4 p-3 sm:p-4 lg:p-5">
          <AppSidebar pathname={pathname} />
          <div className="flex min-h-[calc(100vh-1.5rem)] flex-1 flex-col overflow-hidden rounded-[2rem] border border-white/[0.58] bg-white/[0.34] shadow-wallet backdrop-blur-2xl dark:border-white/10 dark:bg-white/[0.035] sm:min-h-[calc(100vh-2rem)] lg:min-h-[calc(100vh-2.5rem)]">
            <TopNav email={email} />
            <main id="main-content" className="flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-8 lg:px-8">
              {children}
            </main>
          </div>
          <MobileNav />
        </div>
        <SmartEntryDialog />
      </div>
    </SmartEntryProvider>
  );
}
