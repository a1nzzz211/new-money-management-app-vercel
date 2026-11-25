"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { isPasswordLoginEnabled } from "@/lib/auth/password-login";
import { consumeLoginAttempt, loginAttemptKey } from "@/lib/auth/login-limit";
import { LOCALE_COOKIE_OPTIONS } from "@/lib/auth/locale-cookie";
import { siteBaseUrl } from "@/lib/auth/site-url";
import { passwordLoginSchema } from "@/lib/validation";

export type PasswordLoginResult =
  | { ok: true }
  | { ok: false; error: "disabled" | "invalid" | "rate_limited" };

/**
 * Local-only email/password sign-in. Returns a generic error for both a wrong
 * password and an unknown account so the form cannot be used to probe emails.
 */
export async function signInWithPasswordAction(input: {
  email: string;
  password: string;
}): Promise<PasswordLoginResult> {
  if (!isPasswordLoginEnabled()) {
    return { ok: false, error: "disabled" };
  }

  const parsed = passwordLoginSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid" };
  }

  const supabase = await createClient();

  const requestHeaders = await headers();
  const limit = await consumeLoginAttempt(
    supabase,
    loginAttemptKey(requestHeaders),
  );
  if (!limit.ok) return { ok: false, error: "rate_limited" };

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: "invalid" };
  }

  // Public pages read the locale cookie, the app reads profiles.locale. Align
  // them on sign-in so a saved language survives a fresh browser.
  const profile = await getProfile(supabase, data.user?.id);
  if (profile?.locale) {
    const store = await cookies();
    store.set("locale", profile.locale, LOCALE_COOKIE_OPTIONS);
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signInWithGoogle() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${siteBaseUrl()}/auth/callback`,
      queryParams: {
        access_type: "offline",
        prompt: "consent",
      },
    },
  });

  if (error) {
    redirect("/login?error=google");
  }

  if (data.url) {
    redirect(data.url);
  }
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
