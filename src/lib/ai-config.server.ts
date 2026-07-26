import "server-only";

import { decryptToken } from "@/lib/ai-credentials";
import type { AiProviderConfig } from "@/lib/ai-client";
import { getCurrentUser } from "@/lib/data";
import { getAiEncryptionKey, hasSupabaseConfig } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export async function getAuthenticatedAiConfig(): Promise<{
  userId: string;
  config: AiProviderConfig;
}> {
  const user = await getCurrentUser();
  if (!user || !hasSupabaseConfig()) {
    throw new Error("not_configured");
  }
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("ai_provider_settings")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || !data) {
    throw new Error("not_configured");
  }
  return {
    userId: user.id,
    config: {
      baseUrl: data.base_url,
      token: decryptToken(
        {
          ciphertext: data.token_ciphertext,
          iv: data.token_iv,
          authTag: data.token_auth_tag
        },
        getAiEncryptionKey()
      ),
      parseModel: data.parse_model,
      transcriptionModel: data.transcription_model
    }
  };
}
