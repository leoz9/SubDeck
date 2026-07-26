export type BillingCycle = "free" | "weekly" | "monthly" | "quarterly" | "yearly";

export type BillingModel = "free" | "standard" | "bundle";

export type SubscriptionStatus = "active" | "paused" | "cancelled";

export type ReminderLogStatus = "sent" | "skipped" | "failed";
export type Locale = "en" | "zh-CN";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type PriceLine = {
  id: string;
  label: string;
  amount: number;
  currency: string;
  billing_cycle: BillingCycle;
  channel?: string | null;
};

export type Subscription = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  category: string;
  amount: number;
  currency: string;
  billing_cycle: BillingCycle;
  billing_model: BillingModel;
  subscription_channel: string | null;
  tags: string[];
  expires_at: string | null;
  price_lines: PriceLine[];
  next_billing_date: string;
  payment_method: string | null;
  website_url: string | null;
  cancel_url: string | null;
  reminder_days: number[];
  email_reminder_enabled: boolean;
  status: SubscriptionStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Profile = {
  id: string;
  display_name: string | null;
  default_currency: string;
  reminder_email: string | null;
  email_reminder_enabled: boolean;
  reminder_time: string;
  locale: Locale;
  created_at: string;
  updated_at: string;
};

export type AiProviderSettings = {
  user_id: string;
  base_url: string;
  token_ciphertext: string;
  token_iv: string;
  token_auth_tag: string;
  token_suffix: string;
  parse_model: string;
  transcription_model: string;
  created_at: string;
  updated_at: string;
};

export type AiSubscriptionDraftRow = {
  id: string;
  user_id: string;
  draft: Json;
  created_at: string;
  expires_at: string;
};

export type ReminderLog = {
  id: string;
  user_id: string;
  subscription_id: string;
  reminder_date: string;
  days_before: number;
  channel: string;
  status: ReminderLogStatus;
  error_message: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      subscriptions: {
        Row: Subscription;
        Insert: Omit<Subscription, "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<Subscription, "id" | "user_id" | "created_at">>;
        Relationships: [];
      };
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at" | "updated_at" | "locale"> & {
          locale?: Locale;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<Profile, "id" | "created_at">>;
        Relationships: [];
      };
      reminder_logs: {
        Row: ReminderLog;
        Insert: Omit<ReminderLog, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<ReminderLog, "id" | "created_at">>;
        Relationships: [];
      };
      ai_provider_settings: {
        Row: AiProviderSettings;
        Insert: Omit<AiProviderSettings, "created_at" | "updated_at"> & {
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<AiProviderSettings, "user_id" | "created_at">>;
        Relationships: [];
      };
      ai_subscription_drafts: {
        Row: AiSubscriptionDraftRow;
        Insert: Omit<AiSubscriptionDraftRow, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Omit<AiSubscriptionDraftRow, "id" | "user_id" | "created_at">>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
