"use client";

import { Bot, KeyRound, Trash2 } from "lucide-react";
import { clearAiSettings, updateAiSettings } from "@/actions/ai-settings";
import { useI18n } from "@/components/locale-provider";
import { FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { AiSettingsView } from "@/lib/ai-settings-schema";

export function AiSettingsForm({ settings }: { settings: AiSettingsView }) {
  const { t } = useI18n();
  return (
    <Card id="ai-provider">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bot className="size-5" />
          {t("settings.ai")}
        </CardTitle>
        <p className="text-sm text-muted-foreground">{t("settings.aiDescription")}</p>
      </CardHeader>
      <CardContent className="space-y-5">
        <form action={updateAiSettings} className="grid gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <FormField label={t("settings.baseUrl")} htmlFor="base_url">
              <Input
                id="base_url"
                name="base_url"
                type="url"
                required
                defaultValue={settings.baseUrl}
                placeholder="https://api.openai.com/v1"
              />
            </FormField>
          </div>
          <div className="md:col-span-2">
            <FormField
              label={t("settings.apiToken")}
              htmlFor="api_token"
              hint={
                settings.configured
                  ? t("settings.tokenConfigured", { suffix: `••••${settings.tokenSuffix}` })
                  : undefined
              }
            >
              <div className="relative">
                <KeyRound className="absolute left-3 top-3 size-4 text-muted-foreground" />
                <Input
                  id="api_token"
                  name="api_token"
                  type="password"
                  className="pl-9"
                  autoComplete="new-password"
                  placeholder={
                    settings.configured ? t("settings.tokenKeepPlaceholder") : "sk-…"
                  }
                />
              </div>
            </FormField>
          </div>
          <FormField label={t("settings.parseModel")} htmlFor="parse_model">
            <Input id="parse_model" name="parse_model" required defaultValue={settings.parseModel} />
          </FormField>
          <FormField label={t("settings.transcriptionModel")} htmlFor="transcription_model">
            <Input
              id="transcription_model"
              name="transcription_model"
              required
              defaultValue={settings.transcriptionModel}
            />
          </FormField>
          <div className="flex justify-end md:col-span-2">
            <SubmitButton>{t("common.save")}</SubmitButton>
          </div>
        </form>
        {settings.configured ? (
          <form action={clearAiSettings} className="border-t pt-4">
            <Button type="submit" variant="destructive" size="sm">
              <Trash2 className="size-4" />
              {t("settings.clearAi")}
            </Button>
          </form>
        ) : null}
      </CardContent>
    </Card>
  );
}
