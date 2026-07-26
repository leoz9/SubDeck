import { updateSubscription } from "@/actions/subscriptions";
import { PageHeader } from "@/components/page-header";
import { SubscriptionForm } from "@/components/subscription-form";
import { getSubscriptionById } from "@/lib/data";
import { getServerT } from "@/lib/i18n.server";

export async function generateMetadata() {
  const { t } = await getServerT();
  return { title: t("subscriptions.edit") };
}

export default async function EditSubscriptionPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { t } = await getServerT();
  const { id } = await params;
  const subscription = await getSubscriptionById(id);

  return (
    <div>
      <PageHeader
        title={t("subscriptions.editNamed", { name: subscription.name })}
        description={t("subscriptions.editDescription")}
      />
      <SubscriptionForm
        mode="edit"
        subscription={subscription}
        action={updateSubscription.bind(null, subscription.id)}
      />
    </div>
  );
}
