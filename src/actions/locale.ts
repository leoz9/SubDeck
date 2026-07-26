"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { hasSupabaseConfig } from "@/lib/env";
import { normalizeLocale } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";

export async function setLocale(formData: FormData) {
  const locale = normalizeLocale(String(formData.get("locale") ?? "en"));
  const cookieStore = await cookies();
  cookieStore.set("subdeck_locale", locale, {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365
  });

  if (hasSupabaseConfig()) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("profiles").update({ locale }).eq("id", user.id);
    }
  }

  revalidatePath("/", "layout");
}
