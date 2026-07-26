import { z } from "zod";

export const aiSettingsSchema = z.object({
  base_url: z.string().trim().url(),
  api_token: z.string().trim().optional().default(""),
  parse_model: z.string().trim().min(1),
  transcription_model: z.string().trim().min(1)
});

export type AiSettingsInput = z.infer<typeof aiSettingsSchema>;

type StoredSafeSettings = {
  base_url: string;
  token_suffix: string;
  parse_model: string;
  transcription_model: string;
};

export type AiSettingsView = {
  baseUrl: string;
  configured: boolean;
  tokenSuffix: string;
  parseModel: string;
  transcriptionModel: string;
};

export function sanitizeAiSettings(settings: StoredSafeSettings | null): AiSettingsView {
  if (!settings) {
    return {
      baseUrl: "",
      configured: false,
      tokenSuffix: "",
      parseModel: "",
      transcriptionModel: ""
    };
  }
  return {
    baseUrl: settings.base_url,
    configured: true,
    tokenSuffix: settings.token_suffix,
    parseModel: settings.parse_model,
    transcriptionModel: settings.transcription_model
  };
}
