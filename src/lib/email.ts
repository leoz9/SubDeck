import { Resend } from "resend";
import { formatBillingCycle, formatCurrencyAmount, getMonthlyCost } from "@/lib/billing";
import type { Subscription } from "@/types/database";

export type ReminderEmailInput = {
  to: string;
  displayName: string;
  subscription: Subscription;
  daysBefore: number;
};

export async function sendReminderEmail({
  to,
  displayName,
  subscription,
  daysBefore
}: ReminderEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !from) {
    throw new Error("RESEND_API_KEY and RESEND_FROM_EMAIL are required.");
  }

  const resend = new Resend(apiKey);
  const amount =
    subscription.billing_model === "free" || subscription.billing_cycle === "free"
      ? "Free"
      : `${formatCurrencyAmount(getMonthlyCost(subscription), subscription.currency)} / month`;
  const cycle = formatBillingCycle(subscription.billing_cycle);
  const cancelLink = subscription.cancel_url
    ? `<p>If you do not want to continue, open the cancellation link:<br /><a href="${subscription.cancel_url}">${subscription.cancel_url}</a></p>`
    : "";

  return resend.emails.send({
    from,
    to,
    subject: `Subscription due soon: ${subscription.name} bills in ${daysBefore} days`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.5; color: #18181b;">
        <p>Hi ${displayName || "there"},</p>
        <p>Your subscription is coming up for billing:</p>
        <table style="border-collapse: collapse;">
          <tr><td style="padding: 4px 16px 4px 0; color: #71717a;">Name</td><td>${subscription.name}</td></tr>
          <tr><td style="padding: 4px 16px 4px 0; color: #71717a;">Amount</td><td>${amount}</td></tr>
          <tr><td style="padding: 4px 16px 4px 0; color: #71717a;">Billing cycle</td><td>${cycle}</td></tr>
          <tr><td style="padding: 4px 16px 4px 0; color: #71717a;">Billing date</td><td>${subscription.next_billing_date}</td></tr>
          <tr><td style="padding: 4px 16px 4px 0; color: #71717a;">Days left</td><td>${daysBefore}</td></tr>
        </table>
        ${cancelLink}
        <p style="color: #71717a;">SubDeck</p>
      </div>
    `,
    text: [
      `Hi ${displayName || "there"},`,
      "",
      "Your subscription is coming up for billing:",
      `Name: ${subscription.name}`,
      `Amount: ${amount}`,
      `Billing cycle: ${cycle}`,
      `Billing date: ${subscription.next_billing_date}`,
      `Days left: ${daysBefore}`,
      subscription.cancel_url ? `Cancel link: ${subscription.cancel_url}` : "",
      "",
      "SubDeck"
    ]
      .filter(Boolean)
      .join("\n")
  });
}
