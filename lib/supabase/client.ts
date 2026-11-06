import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser-side Supabase client.
 *
 * Auth cookies are HttpOnly (see `cookie-options.ts`), so this client cannot
 * read the signed-in session. The app currently performs all Supabase work on
 * the server; revisit the cookie flags deliberately if browser auth is needed.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
