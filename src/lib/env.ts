export function hasSupabaseConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function getSupabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://example.supabase.co";
}

export function getSupabaseAnonKey(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "missing-anon-key";
}

export function getSupabaseServiceRoleKey(): string | null {
  return process.env.SUPABASE_SERVICE_ROLE_KEY ?? null;
}

export function getAiEncryptionKey(): string {
  const key = process.env.AI_CREDENTIALS_ENCRYPTION_KEY;
  if (!key) {
    throw new Error("AI_CREDENTIALS_ENCRYPTION_KEY is required for AI provider settings.");
  }
  return key;
}
