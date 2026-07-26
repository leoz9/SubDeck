declare namespace NodeJS {
  interface ProcessEnv {
    NEXT_PUBLIC_SUPABASE_URL?: string;
    NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
    SUPABASE_SERVICE_ROLE_KEY?: string;
    RESEND_API_KEY?: string;
    RESEND_FROM_EMAIL?: string;
    CRON_SECRET?: string;
    NEXT_TELEMETRY_DISABLED?: string;
    NODE_ENV?: "development" | "production" | "test";
  }
}

declare const process: {
  env: NodeJS.ProcessEnv;
};
