"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import { getServerT } from "@/lib/i18n.server";

function withMessage(path: string, key: "error" | "success", message: string) {
  return `${path}?${key}=${encodeURIComponent(message)}`;
}

export async function signIn(formData: FormData) {
  const { t } = await getServerT();

  if (!hasSupabaseConfig()) {
    redirect(withMessage("/login", "error", t("toast.supabaseNotConfigured")));
  }

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/dashboard");

  if (!email || !password) {
    redirect(withMessage("/login", "error", t("toast.credentialsRequired")));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(withMessage("/login", "error", error.message));
  }

  redirect(next.startsWith("/") ? next : "/dashboard");
}

export async function signUp(formData: FormData) {
  const { t } = await getServerT();

  if (!hasSupabaseConfig()) {
    redirect(withMessage("/login", "error", t("toast.supabaseNotConfigured")));
  }

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    redirect(withMessage("/login", "error", t("toast.credentialsRequired")));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: email.split("@")[0]
      }
    }
  });

  if (error) {
    redirect(withMessage("/login", "error", error.message));
  }

  redirect(withMessage("/login", "success", t("toast.accountCreated")));
}

export async function signOut() {
  if (hasSupabaseConfig()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }

  redirect("/login");
}
