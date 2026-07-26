import { Suspense } from "react";
import { WalletCards } from "lucide-react";
import { signIn, signUp } from "@/actions/auth";
import { RouteToast } from "@/components/route-toast";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasSupabaseConfig } from "@/lib/env";
import { getServerT } from "@/lib/i18n.server";

export async function generateMetadata() {
  const { t } = await getServerT();
  return { title: t("auth.signIn") };
}

export default async function LoginPage({
  searchParams
}: {
  searchParams?: Promise<{ next?: string; error?: string; success?: string }>;
}) {
  const { t } = await getServerT();
  const params = await searchParams;
  const next = params?.next ?? "/dashboard";
  const configured = hasSupabaseConfig();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <Suspense>
        <RouteToast />
      </Suspense>
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <WalletCards className="size-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">SubDeck</h1>
            <p className="text-sm text-muted-foreground">{t("auth.tagline")}</p>
          </div>
        </div>

        {!configured ? (
          <Card className="mb-4 border-amber-200 bg-amber-50 text-amber-900 shadow-none dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
            <CardContent className="p-4 text-sm">
              {t("auth.previewNotice")}
            </CardContent>
          </Card>
        ) : null}

        <Tabs defaultValue="signin">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signin">{t("auth.signIn")}</TabsTrigger>
            <TabsTrigger value="signup">{t("auth.signUp")}</TabsTrigger>
          </TabsList>
          <TabsContent value="signin">
            <Card>
              <CardHeader>
                <CardTitle>{t("auth.welcomeBack")}</CardTitle>
                <CardDescription>{t("auth.signInDescription")}</CardDescription>
              </CardHeader>
              <CardContent>
                <form action={signIn} className="space-y-4">
                  <input type="hidden" name="next" value={next} />
                  <div className="space-y-2">
                    <Label htmlFor="signin-email">{t("auth.email")}</Label>
                    <Input
                      id="signin-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder={t("auth.emailPlaceholder")}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signin-password">{t("auth.password")}</Label>
                    <Input
                      id="signin-password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      required
                      minLength={6}
                    />
                  </div>
                  <SubmitButton className="w-full">{t("auth.signIn")}</SubmitButton>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="signup">
            <Card>
              <CardHeader>
                <CardTitle>{t("auth.signUp")}</CardTitle>
                <CardDescription>{t("auth.signUpDescription")}</CardDescription>
              </CardHeader>
              <CardContent>
                <form action={signUp} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">{t("auth.email")}</Label>
                    <Input
                      id="signup-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder={t("auth.emailPlaceholder")}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">{t("auth.password")}</Label>
                    <Input
                      id="signup-password"
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={6}
                    />
                  </div>
                  <SubmitButton className="w-full">{t("auth.signUp")}</SubmitButton>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        {!configured ? (
          <Button asChild variant="link" className="mt-4 w-full">
            <a href="/dashboard">{t("auth.openPreview")}</a>
          </Button>
        ) : null}
      </div>
    </main>
  );
}
