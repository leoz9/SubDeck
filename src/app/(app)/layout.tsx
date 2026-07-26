import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import { getProfile } from "@/lib/data";
import { LocaleProvider } from "@/components/locale-provider";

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

  const profile = await getProfile();

  return (
    <LocaleProvider locale={profile.locale}>
      <AppShell email={email}>{children}</AppShell>
    </LocaleProvider>
  );
}
