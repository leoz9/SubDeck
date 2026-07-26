import { createSubscription } from "@/actions/subscriptions";
import { PageHeader } from "@/components/page-header";
import { SubscriptionForm } from "@/components/subscription-form";

export const metadata = {
  title: "New Subscription"
};

export default function NewSubscriptionPage() {
  return (
    <div>
      <PageHeader title="Add Subscription" description="Record the next billing date and reminder preferences." />
      <SubscriptionForm mode="create" action={createSubscription} />
    </div>
  );
}
