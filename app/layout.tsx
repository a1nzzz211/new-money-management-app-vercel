// Watermark: © 2026 a1nzzz211 — https://github.com/a1nzzz211
import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { Roboto, Roboto_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { I18nProvider } from "@/components/providers/i18n-provider";
import { getCurrentProfile } from "@/lib/auth/current";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getServerI18n } from "@/lib/i18n/server";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import {
  SITE_NAME,
  SITE_OWNER_URL,
  SITE_OWNER_USERNAME,
} from "@/lib/site";
import type { AppLocale, ThemeMode } from "@/lib/types";
import "./globals.css";

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
});

const robotoMono = Roboto_Mono({
  variable: "--font-roboto-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: {
      default: SITE_NAME,
      template: `%s | ${SITE_NAME}`,
    },
    description: t.siteDescription,
    authors: [{ name: SITE_OWNER_USERNAME, url: SITE_OWNER_URL }],
    creator: SITE_OWNER_USERNAME,
    publisher: SITE_OWNER_USERNAME,
    // iOS ignores the manifest's display mode on older versions and always
    // wants the touch icon; both are generated from app/apple-icon.png.
    appleWebApp: {
      capable: true,
      title: SITE_NAME,
      statusBarStyle: "default",
    },
    // Next emits the standardized mobile-web-app-capable meta. iOS before 16.4
    // only honours the apple-prefixed one for standalone launches.
    other: {
      "apple-mobile-web-app-capable": "yes",
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#141416" },
  ],
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // getCurrentProfile is request-cached, so dashboard layouts reuse this call
  // instead of querying the profile again. Anonymous visitors have no session,
  // so no auth request or profile query is made for them.
  const [cookieStore, headerStore, { profile }] = await Promise.all([
    cookies(),
    headers(),
    getCurrentProfile(),
  ]);

  // Set per request in proxy.ts; next-themes' inline script needs it too.
  const nonce = headerStore.get("x-nonce") ?? undefined;

  const locale: AppLocale =
    cookieStore.get("locale")?.value === "en" ? "en" : "id";
  const dictionary = getDictionary(locale);

  // A signed-in user's saved theme wins so it follows the account to a new
  // browser. The cookie is only the fallback for signed-out visitors.
  const savedTheme = profile?.theme ?? cookieStore.get("theme")?.value;
  const defaultTheme: ThemeMode =
    savedTheme === "light" || savedTheme === "dark" ? savedTheme : "system";

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${roboto.variable} ${robotoMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider defaultTheme={defaultTheme} nonce={nonce}>
          <I18nProvider
            locale={locale}
            dictionary={dictionary}
            syncDocument={false}
          >
            {children}
          </I18nProvider>
        </ThemeProvider>
        <ServiceWorkerRegister />
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
