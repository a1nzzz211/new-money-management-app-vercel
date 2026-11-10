import { cache } from "react";
import { cookies } from "next/headers";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getProfile } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { AppLocale } from "@/lib/types";

/** Locale for public pages and server components outside the dashboard layout. */
export async function getServerLocale(): Promise<AppLocale> {
  const store = await cookies();
  return store.get("locale")?.value === "en" ? "en" : "id";
}

export async function getServerI18n() {
  const locale = await getServerLocale();
  return { locale, t: getDictionary(locale) };
}

/**
 * Locale for dashboard pages.
 *
 * The dashboard layout renders its client tree with `profiles.locale`, so the
 * server pages must use the same source. Reading only the cookie produced a
 * mixed-language UI whenever the cookie and the profile disagreed, for example
 * right after a fresh sign-in.
 */
export const getDashboardI18n = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return getServerI18n();
  }

  const profile = await getProfile(supabase, user.id);
  const locale = profile?.locale ?? (await getServerLocale());
  return { locale, t: getDictionary(locale) };
});
