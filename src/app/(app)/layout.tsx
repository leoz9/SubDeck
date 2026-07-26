import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";

export default async function AppLayout({
  children
}: {
  children: React.ReactNode;
}) {
  let email: string | null = null;

  if (hasSupabaseConfig()) {
    const supabase = await createClient();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      redirect("/login");
    }

    email = user.email ?? null;
  }

  // The root layout already resolves the locale (profile first) and provides
  // it, so a second provider here would only risk the two disagreeing.
  return <AppShell email={email}>{children}</AppShell>;
}
