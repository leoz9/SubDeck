import { cache } from "react";
import { notFound } from "next/navigation";
import { demoProfile, demoSubscriptions } from "@/lib/demo-data";
import { hasSupabaseConfig } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Subscription } from "@/types/database";

export const getCurrentUser = cache(async () => {
  if (!hasSupabaseConfig()) {
    return {
      id: "demo-user",
      email: "leo@example.com"
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return {
    id: user.id,
    email: user.email ?? null
  };
});

export const getProfile = cache(async (): Promise<Profile> => {
  const user = await getCurrentUser();

  if (!user || !hasSupabaseConfig()) {
    return demoProfile;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error || !data) {
    const profile = {
      id: user.id,
      display_name: user.email?.split("@")[0] ?? null,
      reminder_email: user.email,
      default_currency: "CNY",
      email_reminder_enabled: true,
      reminder_time: "09:00"
    };

    const { data: created } = await supabase
      .from("profiles")
      .insert(profile)
      .select("*")
      .single();

    return created ?? { ...demoProfile, ...profile, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
  }

  return data;
});

export const getSubscriptions = cache(async (): Promise<Subscription[]> => {
  const user = await getCurrentUser();

  if (!user || !hasSupabaseConfig()) {
    return demoSubscriptions;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("subscriptions")
    .select("*")
    .order("next_billing_date", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
});

export const getSubscriptionById = cache(
  async (id: string): Promise<Subscription> => {
    if (!hasSupabaseConfig()) {
      const demoSubscription = demoSubscriptions.find((subscription) => subscription.id === id);
      if (!demoSubscription) {
        notFound();
      }
      return demoSubscription;
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !data) {
      notFound();
    }

    return data;
  }
);
