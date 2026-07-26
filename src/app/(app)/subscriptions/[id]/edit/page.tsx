import { updateSubscription } from "@/actions/subscriptions";
import { PageHeader } from "@/components/page-header";
import { SubscriptionForm } from "@/components/subscription-form";
import { getSubscriptionById } from "@/lib/data";

export const metadata = {
  title: "Edit Subscription"
};

export default async function EditSubscriptionPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const subscription = await getSubscriptionById(id);

  return (
    <div>
      <PageHeader title={`Edit ${subscription.name}`} description="Update billing, payment, and reminder details." />
      <SubscriptionForm
        mode="edit"
        subscription={subscription}
        action={updateSubscription.bind(null, subscription.id)}
      />
    </div>
  );
}
