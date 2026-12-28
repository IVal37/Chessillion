import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const googleAuthEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "1";

/** Null in local demo mode. Used for authentication only: game data always goes through the API. */
export function browserSupabase(): SupabaseClient | null {
  return url && key ? createBrowserClient(url, key) : null;
}

/**
 * Gives first-time visitors an anonymous account. It happens in the browser, and only when someone
 * actually starts playing, so Supabase's per-address limits apply to the real visitor.
 */
export async function ensureSignedIn(): Promise<void> {
  const supabase = browserSupabase();
  if (!supabase) return;
  const { data } = await supabase.auth.getSession();
  if (data.session) return;
  const { error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
}
