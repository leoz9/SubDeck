"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/data";
import { hasSupabaseConfig } from "@/lib/env";
import { parseSubscriptionFormData } from "@/lib/subscription-schema";
import { createClient } from "@/lib/supabase/server";

function subscriptionsPath(key: "error" | "success", message: string) {
  return `/subscriptions?${key}=${encodeURIComponent(message)}`;
}

function formPath(id: string | null, key: "error" | "success", message: string) {
  const base = id ? `/subscriptions/${id}/edit` : "/subscriptions/new";
  return `${base}?${key}=${encodeURIComponent(message)}`;
}

export async function createSubscription(formData: FormData) {
  const result = parseSubscriptionFormData(formData);

  if (!result.success) {
    redirect(formPath(null, "error", result.error.issues[0]?.message ?? "Invalid form data."));
  }

  if (!hasSupabaseConfig()) {
    redirect(formPath(null, "error", "Connect Supabase to save subscriptions."));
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

  revalidatePath("/dashboard");
  revalidatePath("/subscriptions");
  revalidatePath("/calendar");
  redirect(subscriptionsPath("success", "Subscription added."));
}

export async function updateSubscription(id: string, formData: FormData) {
  const result = parseSubscriptionFormData(formData);

  if (!result.success) {
    redirect(formPath(id, "error", result.error.issues[0]?.message ?? "Invalid form data."));
  }

  if (!hasSupabaseConfig()) {
    redirect(formPath(id, "error", "Connect Supabase to update subscriptions."));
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
  redirect(subscriptionsPath("success", "Subscription updated."));
}

export async function deleteSubscription(id: string) {
  if (!hasSupabaseConfig()) {
    redirect(subscriptionsPath("error", "Connect Supabase to delete subscriptions."));
  }

  const supabase = await createClient();
  const { error } = await supabase.from("subscriptions").delete().eq("id", id);

  if (error) {
    redirect(subscriptionsPath("error", error.message));
  }

  revalidatePath("/dashboard");
  revalidatePath("/subscriptions");
  revalidatePath("/calendar");
  redirect(subscriptionsPath("success", "Subscription deleted."));
}
