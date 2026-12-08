export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    "";

  const isConfigured =
    Boolean(url && anonKey) &&
    !url.includes("your-project-id.supabase.co") &&
    !anonKey.includes("your-anon-or-publishable-key");

  return { url, anonKey, isConfigured };
}
