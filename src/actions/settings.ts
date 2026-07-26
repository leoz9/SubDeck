"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/data";
import { hasSupabaseConfig } from "@/lib/env";
import { getServerT } from "@/lib/i18n.server";
import { parseSettingsFormData } from "@/lib/subscription-schema";
import { createClient } from "@/lib/supabase/server";

function settingsPath(key: "error" | "success", message: string) {
  return `/settings?${key}=${encodeURIComponent(message)}`;
}

export async function updateSettings(formData: FormData) {
  const { t } = await getServerT();
  const result = parseSettingsFormData(formData);

  if (!result.success) {
    redirect(
      settingsPath("error", result.error.issues[0]?.message ?? t("toast.invalidSettings"))
    );
  }

  if (!hasSupabaseConfig()) {
    redirect(settingsPath("error", t("toast.supabaseSettings")));
  }

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    ...result.data
  });

  if (error) {
    redirect(settingsPath("error", error.message));
  }

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  redirect(settingsPath("success", t("toast.settingsSaved")));
}
