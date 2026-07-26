import { createSubscription } from "@/actions/subscriptions";
import { PageHeader } from "@/components/page-header";
import { SubscriptionForm } from "@/components/subscription-form";
import { aiSubscriptionDraftSchema, type AiSubscriptionDraft } from "@/lib/ai-draft";
import { getCurrentUser } from "@/lib/data";
import { hasSupabaseConfig } from "@/lib/env";
import { getServerT } from "@/lib/i18n.server";
import { createClient } from "@/lib/supabase/server";

const draftIdPattern = /^[0-9a-f-]{8,64}$/i;

export async function generateMetadata() {
  const { t } = await getServerT();
  return { title: t("subscriptions.new") };
}

/**
 * Loads an AI draft for the signed-in owner only. Unknown, foreign, expired, or
 * malformed drafts resolve to `null` so the page falls back to an empty form.
 */
async function loadOwnedDraft(draftId: string): Promise<AiSubscriptionDraft | null> {
  if (!draftIdPattern.test(draftId) || !hasSupabaseConfig()) {
    return null;
  }

  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ai_subscription_drafts")
    .select("draft, expires_at")
    .eq("id", draftId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  if (new Date(data.expires_at).getTime() <= Date.now()) {
    return null;
  }

  const parsed = aiSubscriptionDraftSchema.safeParse(data.draft);
  return parsed.success ? parsed.data : null;
}

export default async function NewSubscriptionPage({
  searchParams
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { t } = await getServerT();
  const params = (await searchParams) ?? {};
  const rawDraftId = Array.isArray(params.draft) ? params.draft[0] : params.draft;
  const draftId = rawDraftId?.trim() ? rawDraftId.trim() : undefined;
  const draft = draftId ? await loadOwnedDraft(draftId) : null;

  return (
    <div>
      <PageHeader title={t("subscriptions.add")} description={t("subscriptions.addDescription")} />
      <SubscriptionForm
        mode="create"
        action={createSubscription}
        draft={draft}
        draftId={draftId}
      />
    </div>
  );
}
