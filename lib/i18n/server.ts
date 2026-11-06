import { cookies } from "next/headers";
import { getDictionary } from "@/lib/i18n/dictionaries";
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
