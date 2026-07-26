"use client";

import { LogOut, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { signOut } from "@/actions/auth";
import { useI18n } from "@/components/locale-provider";
import { LocaleToggle } from "@/components/locale-toggle";
import { useSmartEntry } from "@/components/smart-entry-provider";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

export function TopNav({ email }: { email?: string | null }) {
  const { t } = useI18n();
  const { openSmartEntry } = useSmartEntry();

  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-4">
      <div className="liquid-glass flex h-16 items-center justify-between gap-3 rounded-full px-4 sm:px-5">
        <div>
          <p className="text-sm font-medium">SubDeck</p>
          <p className="hidden text-xs text-muted-foreground sm:block">
            {email ?? t("nav.localPreview")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={openSmartEntry}
            title={t("nav.smartAdd")}
            aria-label={t("nav.smartAdd")}
          >
            <Sparkles className="size-4" />
            <span className="hidden sm:inline">{t("nav.smartAdd")}</span>
          </Button>
          <Button asChild size="sm">
            <Link href="/subscriptions/new" aria-label={t("nav.add")}>
              <Plus className="size-4" />
              <span className="hidden sm:inline">{t("nav.add")}</span>
            </Link>
          </Button>
          <LocaleToggle />
          <ThemeToggle />
          {email ? (
            <form action={signOut}>
              <Button
                type="submit"
                variant="ghost"
                size="icon"
                title={t("nav.signOut")}
                aria-label={t("nav.signOut")}
              >
                <LogOut className="size-4" />
              </Button>
            </form>
          ) : null}
        </div>
      </div>
    </header>
  );
}
