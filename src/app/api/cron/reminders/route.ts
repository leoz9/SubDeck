import { NextResponse } from "next/server";
import { dateToDateOnly, getDaysUntilBilling } from "@/lib/billing";
import { sendReminderEmail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile, Subscription } from "@/types/database";

type CronResult = {
  scanned: number;
  sent: number;
  skipped: number;
  failed: number;
  errors: string[];
};

function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  return Boolean(
    secret &&
      authorization &&
      (authorization === secret || authorization === `Bearer ${secret}`)
  );
}

async function getProfileMap(userIds: string[]) {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .in("id", Array.from(new Set(userIds)));

  return new Map((data ?? []).map((profile: Profile) => [profile.id, profile]));
}

async function getFallbackEmail(userId: string) {
  const supabase = createAdminClient();
  const { data } = await supabase.auth.admin.getUserById(userId);
  return data.user?.email ?? null;
}

async function hasReminderLog(
  subscriptionId: string,
  reminderDate: string,
  daysBefore: number
) {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("reminder_logs")
    .select("id")
    .eq("subscription_id", subscriptionId)
    .eq("reminder_date", reminderDate)
    .eq("days_before", daysBefore)
    .eq("channel", "email")
    .maybeSingle();

  return Boolean(data);
}

async function insertReminderLog(input: {
  userId: string;
  subscriptionId: string;
  reminderDate: string;
  daysBefore: number;
  status: "sent" | "skipped" | "failed";
  errorMessage?: string;
}) {
  const supabase = createAdminClient();
  await supabase.from("reminder_logs").insert({
    user_id: input.userId,
    subscription_id: input.subscriptionId,
    reminder_date: input.reminderDate,
    days_before: input.daysBefore,
    channel: "email",
    status: input.status,
    error_message: input.errorMessage ?? null
  });
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const today = new Date();
  const reminderDate = dateToDateOnly(today);
  const result: CronResult = {
    scanned: 0,
    sent: 0,
    skipped: 0,
    failed: 0,
    errors: []
  };

  const { data: subscriptions, error } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("status", "active")
    .eq("email_reminder_enabled", true);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const activeSubscriptions = (subscriptions ?? []) as Subscription[];
  const profiles = await getProfileMap(activeSubscriptions.map((item) => item.user_id));

  for (const subscription of activeSubscriptions) {
    result.scanned += 1;
    const daysBefore = getDaysUntilBilling(subscription.next_billing_date, today);

    if (!subscription.reminder_days.includes(daysBefore)) {
      continue;
    }

    if (await hasReminderLog(subscription.id, reminderDate, daysBefore)) {
      result.skipped += 1;
      continue;
    }

    const profile = profiles.get(subscription.user_id);

    if (profile?.email_reminder_enabled === false) {
      await insertReminderLog({
        userId: subscription.user_id,
        subscriptionId: subscription.id,
        reminderDate,
        daysBefore,
        status: "skipped"
      });
      result.skipped += 1;
      continue;
    }

    const fallbackEmail = profile?.reminder_email ? null : await getFallbackEmail(subscription.user_id);
    const to = profile?.reminder_email ?? fallbackEmail;

    if (!to) {
      await insertReminderLog({
        userId: subscription.user_id,
        subscriptionId: subscription.id,
        reminderDate,
        daysBefore,
        status: "failed",
        errorMessage: "No reminder email available."
      });
      result.failed += 1;
      result.errors.push(`${subscription.name}: no reminder email available`);
      continue;
    }

    try {
      await sendReminderEmail({
        to,
        displayName: profile?.display_name ?? "there",
        subscription,
        daysBefore
      });
      await insertReminderLog({
        userId: subscription.user_id,
        subscriptionId: subscription.id,
        reminderDate,
        daysBefore,
        status: "sent"
      });
      result.sent += 1;
    } catch (sendError) {
      const message = sendError instanceof Error ? sendError.message : "Unknown email error";
      await insertReminderLog({
        userId: subscription.user_id,
        subscriptionId: subscription.id,
        reminderDate,
        daysBefore,
        status: "failed",
        errorMessage: message
      });
      result.failed += 1;
      result.errors.push(`${subscription.name}: ${message}`);
    }
  }

  return NextResponse.json(result);
}
