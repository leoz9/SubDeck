"use client";

import { updateSettings } from "@/actions/settings";
import { currencies } from "@/lib/constants";
import { FormField } from "@/components/form-field";
import { SubmitButton } from "@/components/submit-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { Profile } from "@/types/database";

export function SettingsForm({ profile }: { profile: Profile }) {
  return (
    <form action={updateSettings} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <FormField label="Display Name" htmlFor="display_name">
            <Input id="display_name" name="display_name" autoComplete="name" defaultValue={profile.display_name ?? ""} placeholder="Leo" />
          </FormField>
          <FormField label="Default Currency" htmlFor="default_currency">
            <Select name="default_currency" defaultValue={profile.default_currency}>
              <SelectTrigger id="default_currency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {currencies.map((currency) => (
                  <SelectItem key={currency} value={currency}>
                    {currency}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Reminder Email" htmlFor="reminder_email">
            <Input
              id="reminder_email"
              name="reminder_email"
              type="email"
              autoComplete="email"
              defaultValue={profile.reminder_email ?? ""}
              placeholder="leo@example.com"
            />
          </FormField>
          <FormField label="Reminder Time" htmlFor="reminder_time">
            <Input id="reminder_time" name="reminder_time" type="time" defaultValue={profile.reminder_time} />
          </FormField>
          <div className="md:col-span-2">
            <FormField label="Email Reminders" htmlFor="email_reminder_enabled">
              <div className="flex h-10 items-center gap-3 rounded-md border px-3">
                <Switch id="email_reminder_enabled" name="email_reminder_enabled" defaultChecked={profile.email_reminder_enabled} />
                <span className="text-sm text-muted-foreground">Send subscription reminder emails</span>
              </div>
            </FormField>
          </div>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <SubmitButton>Save Settings</SubmitButton>
      </div>
    </form>
  );
}
