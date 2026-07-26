"use client";

import { Languages } from "lucide-react";
import { setLocale } from "@/actions/locale";
import { useI18n } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";

export function LocaleToggle() {
  const { locale } = useI18n();
  const nextLocale = locale === "en" ? "zh-CN" : "en";

  return (
    <form action={setLocale}>
      <input type="hidden" name="locale" value={nextLocale} />
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        className="gap-1.5 px-2.5"
        title={locale === "en" ? "切换到中文" : "Switch to English"}
      >
        <Languages className="size-4" />
        <span className="text-xs font-semibold">{locale === "en" ? "中" : "EN"}</span>
      </Button>
    </form>
  );
}
