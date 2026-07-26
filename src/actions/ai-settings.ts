"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { aiSettingsSchema } from "@/lib/ai-settings-schema";
import { encryptToken } from "@/lib/ai-credentials";
import { validateAiBaseUrl } from "@/lib/ai-url";
import { getCurrentUser } from "@/lib/data";
import { getAiEncryptionKey, hasSupabaseConfig } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

function settingsPath(key: "error" | "success", message: string) {
  return `/settings?${key}=${encodeURIComponent(message)}#ai-provider`;
}

export async function updateAiSettings(formData: FormData) {
  const result = aiSettingsSchema.safeParse({
    base_url: formData.get("base_url"),
    api_token: formData.get("api_token"),
    parse_model: formData.get("parse_model"),
    transcription_model: formData.get("transcription_model")
  });
  if (!result.success) {
    redirect(settingsPath("error", result.error.issues[0]?.message ?? "Invalid AI settings."));
  }
  if (!hasSupabaseConfig()) {
    redirect(settingsPath("error", "Connect Supabase to save AI settings."));
  }
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  let baseUrl: string;
  try {
    baseUrl = await validateAiBaseUrl(result.data.base_url, {
      allowDevelopmentLoopback: process.env.NODE_ENV === "development"
    });
  } catch (error) {
    redirect(settingsPath("error", error instanceof Error ? error.message : "Invalid Base URL."));
  }

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("ai_provider_settings")
    .select("token_ciphertext,token_iv,token_auth_tag,token_suffix")
    .eq("user_id", user.id)
    .maybeSingle();

  const token = result.data.api_token;
  if (!token && !existing) {
    redirect(settingsPath("error", "API Token is required."));
  }
  const encrypted = token ? encryptToken(token, getAiEncryptionKey()) : null;
  const { error } = await admin.from("ai_provider_settings").upsert({
    user_id: user.id,
    base_url: baseUrl!,
    token_ciphertext: encrypted?.ciphertext ?? existing!.token_ciphertext,
    token_iv: encrypted?.iv ?? existing!.token_iv,
    token_auth_tag: encrypted?.authTag ?? existing!.token_auth_tag,
    token_suffix: token ? token.slice(-4) : existing!.token_suffix,
    parse_model: result.data.parse_model,
    transcription_model: result.data.transcription_model
  });
  if (error) {
    redirect(settingsPath("error", error.message));
  }
  revalidatePath("/settings");
  redirect(settingsPath("success", "AI configuration saved."));
}

export async function clearAiSettings() {
  const user = await getCurrentUser();
  if (!user || !hasSupabaseConfig()) {
    redirect(settingsPath("error", "No saved AI configuration."));
  }
  const admin = createAdminClient();
  const { error } = await admin.from("ai_provider_settings").delete().eq("user_id", user.id);
  if (error) {
    redirect(settingsPath("error", error.message));
  }
  revalidatePath("/settings");
  redirect(settingsPath("success", "AI configuration cleared."));
}
