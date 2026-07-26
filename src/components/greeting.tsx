"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "@/components/locale-provider";
import type { TranslationKey } from "@/lib/i18n";

function getTimeOfDayGreetingKey(hour: number): TranslationKey {
  if (hour < 5) {
    return "greeting.night";
  }
  if (hour < 12) {
    return "greeting.morning";
  }
  if (hour < 18) {
    return "greeting.afternoon";
  }
  return "greeting.evening";
}

const subscribe = () => () => {};

/**
 * Time-of-day greeting based on the visitor's local clock. Rendered as a
 * neutral "Hello" on the server, then upgraded on the client so the greeting
 * never reflects the server's timezone.
 */
export function Greeting({ name }: { name: string }) {
  const { t } = useI18n();
  const greetingKey = useSyncExternalStore<TranslationKey>(
    subscribe,
    () => getTimeOfDayGreetingKey(new Date().getHours()),
    () => "greeting.hello"
  );

  return <>{t("greeting.withName", { greeting: t(greetingKey), name })}</>;
}
