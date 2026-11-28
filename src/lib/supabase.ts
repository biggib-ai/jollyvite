import "server-only";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

export const INVITE_STORAGE_BUCKET = "party-invites";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

let cachedAdminClient: SupabaseClient | null = null;

/**
 * Server-only Supabase client using `SUPABASE_SERVICE_ROLE_KEY`.
 * Bypasses public RLS safely inside Server Components & Route Handlers so
 * `admin_token` and guest allergy/contact details never need public anon policies.
 */
export function getSupabaseServerClient(): SupabaseClient | null {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const url = rawUrl?.replace(/\/rest\/v1\/?$/, "").replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    return null;
  }

  if (!cachedAdminClient) {
    cachedAdminClient = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return cachedAdminClient;
}
