import { cookies, headers } from "next/headers";
import { hasSupabaseConfig } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import {
  resolveLocale,
  translate,
  type Locale,
  type TranslationKey
} from "@/lib/i18n";

export const LOCALE_COOKIE = "subdeck_locale";

/**
 * Picks the first `Accept-Language` entry we can map to a supported locale so a
 * first-time visitor with a Chinese browser starts in Chinese.
 */
function preferredLocaleFromHeader(acceptLanguage: string | null): string | null {
  if (!acceptLanguage) {
    return null;
  }

  const tags = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const quality = params
        .map((param) => param.trim())
        .find((param) => param.startsWith("q="));
      return {
        tag: tag.trim().toLowerCase(),
        quality: quality ? Number.parseFloat(quality.slice(2)) : 1
      };
    })
    .filter((entry) => entry.tag.length > 0 && !Number.isNaN(entry.quality))
    .sort((a, b) => b.quality - a.quality);

  return tags.find((entry) => entry.tag.startsWith("zh"))?.tag ?? tags[0]?.tag ?? null;
}

/**
 * Cookie-then-browser locale, without touching the database. Used by the root
 * layout, which renders for unauthenticated visitors too.
 */
export async function resolveRequestLocale(): Promise<Locale> {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);

  return resolveLocale(
    null,
    cookieStore.get(LOCALE_COOKIE)?.value ?? null,
    preferredLocaleFromHeader(headerList.get("accept-language"))
  );
}

/**
 * Resolves the active locale for server components: the authenticated profile
 * wins, then the cookie, then the browser preference, then English.
 */
export async function getLocale(): Promise<Locale> {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value ?? null;
  const browserLocale = preferredLocaleFromHeader(headerList.get("accept-language"));

  if (!hasSupabaseConfig()) {
    return resolveLocale(null, cookieLocale, browserLocale);
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return resolveLocale(null, cookieLocale, browserLocale);
  }

  const { data } = await supabase
    .from("profiles")
    .select("locale")
    .eq("id", user.id)
    .maybeSingle();

  return resolveLocale(data?.locale ?? null, cookieLocale, browserLocale);
}

export type ServerTranslator = (
  key: TranslationKey,
  values?: Record<string, string | number>
) => string;

/** Server-side counterpart of `useI18n()` for React Server Components. */
export async function getServerT(): Promise<{
  locale: Locale;
  t: ServerTranslator;
}> {
  const locale = await getLocale();
  return { locale, t: (key, values) => translate(locale, key, values) };
}
