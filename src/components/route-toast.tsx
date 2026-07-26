"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useI18n } from "@/components/locale-provider";
import { isTranslationKey } from "@/lib/i18n";

export function RouteToast() {
  const searchParams = useSearchParams();
  const { t } = useI18n();

  useEffect(() => {
    // Server actions may hand back either a dictionary key or an already
    // localized message (upstream provider errors cannot be translated).
    const resolve = (message: string) =>
      isTranslationKey(message) ? t(message) : message;
    const error = searchParams.get("error");
    const success = searchParams.get("success");

    if (error) {
      toast.error(resolve(error));
    }

    if (success) {
      toast.success(resolve(success));
    }
  }, [searchParams, t]);

  return null;
}
