"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/data";
import { hasSupabaseConfig } from "@/lib/env";
import { parseSettingsFormData } from "@/lib/subscription-schema";
import { createClient } from "@/lib/supabase/server";

function settingsPath(key: "error" | "success", message: string) {
  return `/settings?${key}=${encodeURIComponent(message)}`;
}

export async function updateSettings(formData: FormData) {
  const result = parseSettingsFormData(formData);

  if (!result.success) {
    redirect(settingsPath("error", result.error.issues[0]?.message ?? "Invalid settings."));
  }

  if (!hasSupabaseConfig()) {
    redirect(settingsPath("error", "Connect Supabase to save settings."));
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
  redirect(settingsPath("success", "Settings saved."));
}
