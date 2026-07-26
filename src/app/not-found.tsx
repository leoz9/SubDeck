import Link from "next/link";
import { WalletCards } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getServerT } from "@/lib/i18n.server";

export default async function NotFound() {
  const { t } = await getServerT();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <WalletCards className="size-6" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold">{t("notFound.title")}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          {t("notFound.description")}
        </p>
        <Button asChild className="mt-6">
          <Link href="/dashboard">{t("notFound.backToDashboard")}</Link>
        </Button>
      </div>
    </main>
  );
}
