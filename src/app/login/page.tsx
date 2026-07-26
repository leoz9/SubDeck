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

export const metadata = {
  title: "Sign In"
};

export default async function LoginPage({
  searchParams
}: {
  searchParams?: Promise<{ next?: string; error?: string; success?: string }>;
}) {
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
            <p className="text-sm text-muted-foreground">Track subscriptions without connecting banks.</p>
          </div>
        </div>

        {!configured ? (
          <Card className="mb-4 border-amber-200 bg-amber-50 text-amber-900 shadow-none dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
            <CardContent className="p-4 text-sm">
              Supabase env vars are not configured. App pages will open in local preview mode.
            </CardContent>
          </Card>
        ) : null}

        <Tabs defaultValue="signin">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signin">Sign In</TabsTrigger>
            <TabsTrigger value="signup">Sign Up</TabsTrigger>
          </TabsList>
          <TabsContent value="signin">
            <Card>
              <CardHeader>
                <CardTitle>Welcome back</CardTitle>
                <CardDescription>Use your email and password to continue.</CardDescription>
              </CardHeader>
              <CardContent>
                <form action={signIn} className="space-y-4">
                  <input type="hidden" name="next" value={next} />
                  <div className="space-y-2">
                    <Label htmlFor="signin-email">Email</Label>
                    <Input
                      id="signin-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder="you@example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signin-password">Password</Label>
                    <Input
                      id="signin-password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      required
                      minLength={6}
                    />
                  </div>
                  <SubmitButton className="w-full">Sign In</SubmitButton>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="signup">
            <Card>
              <CardHeader>
                <CardTitle>Create account</CardTitle>
                <CardDescription>Supabase creates your profile on first sign up.</CardDescription>
              </CardHeader>
              <CardContent>
                <form action={signUp} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <Input
                      id="signup-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      placeholder="you@example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={6}
                    />
                  </div>
                  <SubmitButton className="w-full">Create Account</SubmitButton>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        {!configured ? (
          <Button asChild variant="link" className="mt-4 w-full">
            <a href="/dashboard">Open local preview</a>
          </Button>
        ) : null}
      </div>
    </main>
  );
}
