import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { LOCALE_COOKIE_OPTIONS } from "@/lib/auth/locale-cookie";
import { safeRedirectPath } from "@/lib/auth/safe-redirect";

/**
 * OAuth callback: Supabase redirects here with ?code=...
 * We exchange the code for a session, then send the user to the dashboard.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeRedirectPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const response = NextResponse.redirect(new URL(next, origin));
      const profile = await getProfile(supabase, data.user?.id);
      if (profile?.locale) {
        response.cookies.set(
          "locale",
          profile.locale,
          LOCALE_COOKIE_OPTIONS,
        );
      }
      return response;
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
