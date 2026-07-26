import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { SubscriptionTable } from "@/components/subscription-table";
import { Button } from "@/components/ui/button";
import { getSubscriptions } from "@/lib/data";

export const metadata = {
  title: "Subscriptions"
};

export default async function SubscriptionsPage() {
  const subscriptions = await getSubscriptions();

  return (
    <div>
      <PageHeader
        title="Subscriptions"
        description="Search, filter, edit, and remove manually tracked subscriptions."
        action={
          <Button asChild>
            <Link href="/subscriptions/new">
              <Plus className="size-4" />
              Add Subscription
            </Link>
          </Button>
        }
      />
      <SubscriptionTable subscriptions={subscriptions} />
    </div>
  );
}
