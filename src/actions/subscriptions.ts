"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/data";
import { hasSupabaseConfig } from "@/lib/env";
import { getServerT } from "@/lib/i18n.server";
import { parseSubscriptionFormData } from "@/lib/subscription-schema";
import { createClient } from "@/lib/supabase/server";

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

function subscriptionsPath(key: "error" | "success", message: string) {
  return `/subscriptions?${key}=${encodeURIComponent(message)}`;
}

function formPath(id: string | null, key: "error" | "success", message: string) {
  const base = id ? `/subscriptions/${id}/edit` : "/subscriptions/new";
  return `${base}?${key}=${encodeURIComponent(message)}`;
}

/**
 * Removes an AI draft once it has been turned into a real subscription. The
 * delete is owner-scoped and never blocks the successful creation.
 */
async function deleteConsumedDraft(
  supabase: ServerSupabaseClient,
  formData: FormData,
  userId: string
) {
  const draftId = String(formData.get("ai_draft_id") ?? "").trim();

  if (!draftId) {
    return;
  }

  try {
    await supabase
      .from("ai_subscription_drafts")
      .delete()
      .eq("id", draftId)
      .eq("user_id", userId);
  } catch {
    // Consumed drafts also expire on their own after 15 minutes.
  }
}

export async function createSubscription(formData: FormData) {
  const { t } = await getServerT();
  const result = parseSubscriptionFormData(formData);

  if (!result.success) {
    redirect(formPath(null, "error", t("toast.invalidSubscription")));
  }

  if (!hasSupabaseConfig()) {
    redirect(formPath(null, "error", t("toast.supabaseSubscriptions")));
  }

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { error } = await supabase.from("subscriptions").insert({
    ...result.data,
    user_id: user.id
  });

  if (error) {
    redirect(formPath(null, "error", error.message));
  }

  await deleteConsumedDraft(supabase, formData, user.id);

  revalidatePath("/dashboard");
  revalidatePath("/subscriptions");
  revalidatePath("/calendar");
  redirect(subscriptionsPath("success", t("toast.subscriptionAdded")));
}

export async function updateSubscription(id: string, formData: FormData) {
  const { t } = await getServerT();
  const result = parseSubscriptionFormData(formData);

  if (!result.success) {
    redirect(formPath(id, "error", t("toast.invalidSubscription")));
  }

  if (!hasSupabaseConfig()) {
    redirect(formPath(id, "error", t("toast.supabaseSubscriptions")));
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("subscriptions")
    .update(result.data)
    .eq("id", id);

  if (error) {
    redirect(formPath(id, "error", error.message));
  }

  revalidatePath("/dashboard");
  revalidatePath("/subscriptions");
  revalidatePath("/calendar");
  redirect(subscriptionsPath("success", t("toast.subscriptionUpdated")));
}

export async function deleteSubscription(id: string) {
  const { t } = await getServerT();

  if (!hasSupabaseConfig()) {
    redirect(subscriptionsPath("error", t("toast.supabaseSubscriptions")));
  }

  const supabase = await createClient();
  const { error } = await supabase.from("subscriptions").delete().eq("id", id);

  if (error) {
    redirect(subscriptionsPath("error", error.message));
  }

  revalidatePath("/dashboard");
  revalidatePath("/subscriptions");
  revalidatePath("/calendar");
  redirect(subscriptionsPath("success", t("toast.subscriptionDeleted")));
}
