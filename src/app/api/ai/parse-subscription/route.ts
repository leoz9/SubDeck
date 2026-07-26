import { NextResponse } from "next/server";
import { z } from "zod";
import { parseSubscriptionText } from "@/lib/ai-client";
import { getAuthenticatedAiConfig } from "@/lib/ai-config.server";
import { aiErrorResponse } from "@/lib/ai-route";
import { validateAiBaseUrl } from "@/lib/ai-url";
import { createAdminClient } from "@/lib/supabase/admin";

const requestSchema = z.object({
  text: z.string().trim().min(1).max(10_000),
  locale: z.enum(["en", "zh-CN"]),
  timeZone: z.string().trim().min(1).max(100)
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    // Malformed JSON is a client mistake, not an upstream failure.
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  try {
    const input = requestSchema.parse(body);
    new Intl.DateTimeFormat("en", { timeZone: input.timeZone }).format();
    const { userId, config } = await getAuthenticatedAiConfig();
    config.baseUrl = await validateAiBaseUrl(config.baseUrl, {
      allowDevelopmentLoopback: process.env.NODE_ENV === "development"
    });
    const currentDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: input.timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());
    const draft = await parseSubscriptionText({ ...input, currentDate }, config);
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("ai_subscription_drafts")
      .insert({
        user_id: userId,
        draft,
        expires_at: new Date(Date.now() + 15 * 60_000).toISOString()
      })
      .select("id")
      .single();
    if (error || !data) throw new Error("draft_storage_failed");
    return NextResponse.json({ draftId: data.id });
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof RangeError) {
      return NextResponse.json({ error: "invalid_request" }, { status: 400 });
    }
    return aiErrorResponse(error);
  }
}
