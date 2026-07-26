import { Moon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { SettingsForm } from "@/components/settings-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getProfile } from "@/lib/data";

export const metadata = {
  title: "Settings"
};

export default async function SettingsPage() {
  const profile = await getProfile();

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Set defaults for currency, reminder email, reminder behavior, and appearance."
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <SettingsForm profile={profile} />
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="flex items-center gap-3">
                <Moon className="size-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Dark mode</p>
                  <p className="text-xs text-muted-foreground">Toggle between light and dark.</p>
                </div>
              </div>
              <ThemeToggle />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
