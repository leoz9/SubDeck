import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { SubscriptionTable } from "@/components/subscription-table";
import { Button } from "@/components/ui/button";
import { getSubscriptions } from "@/lib/data";
import { getServerT } from "@/lib/i18n.server";

export async function generateMetadata() {
  const { t } = await getServerT();
  return { title: t("subscriptions.title") };
}

export default async function SubscriptionsPage() {
  const { t } = await getServerT();
  const subscriptions = await getSubscriptions();

  return (
    <div>
      <PageHeader
        title={t("subscriptions.title")}
        description={t("subscriptions.subtitle")}
        action={
          <Button asChild>
            <Link href="/subscriptions/new">
              <Plus className="size-4" />
              {t("subscriptions.add")}
            </Link>
          </Button>
        }
      />
      <SubscriptionTable subscriptions={subscriptions} />
    </div>
  );
}
