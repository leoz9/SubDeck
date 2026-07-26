import { Moon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { SettingsForm } from "@/components/settings-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getProfile } from "@/lib/data";
import { AiSettingsForm } from "@/components/ai-settings-form";
import { getAiSettings } from "@/lib/data";
import { getServerT } from "@/lib/i18n.server";

export async function generateMetadata() {
  const { t } = await getServerT();
  return { title: t("settings.title") };
}

export default async function SettingsPage() {
  const [{ t }, profile, aiSettings] = await Promise.all([
    getServerT(),
    getProfile(),
    getAiSettings()
  ]);

  return (
    <div>
      <PageHeader title={t("settings.title")} description={t("settings.subtitle")} />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <SettingsForm profile={profile} />
        <Card>
          <CardHeader>
            <CardTitle>{t("settings.appearance")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="flex items-center gap-3">
                <Moon className="size-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{t("settings.darkMode")}</p>
                  <p className="text-xs text-muted-foreground">{t("settings.darkModeHint")}</p>
                </div>
              </div>
              <ThemeToggle />
            </div>
          </CardContent>
        </Card>
      </div>
      <div className="mt-6">
        <AiSettingsForm settings={aiSettings} />
      </div>
    </div>
  );
}
