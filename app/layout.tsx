// Watermark: © 2026 a1nzzz211 — https://github.com/a1nzzz211
import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { Roboto, Roboto_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { I18nProvider } from "@/components/providers/i18n-provider";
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

export const metadata: Metadata = {
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Lacak pengeluaran, atur anggaran, dan capai target tabungan Anda.",
  authors: [{ name: SITE_OWNER_USERNAME, url: SITE_OWNER_URL }],
  creator: SITE_OWNER_USERNAME,
  publisher: SITE_OWNER_USERNAME,
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#171717" },
  ],
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);

  // Set per request in proxy.ts; next-themes' inline script needs it too.
  const nonce = headerStore.get("x-nonce") ?? undefined;

  const locale: AppLocale =
    cookieStore.get("locale")?.value === "en" ? "en" : "id";

  const cookieTheme = cookieStore.get("theme")?.value;
  const defaultTheme: ThemeMode =
    cookieTheme === "light" || cookieTheme === "dark"
      ? cookieTheme
      : "system";

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${roboto.variable} ${robotoMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider defaultTheme={defaultTheme} nonce={nonce}>
          <I18nProvider locale={locale}>{children}</I18nProvider>
        </ThemeProvider>
        <ServiceWorkerRegister />
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
