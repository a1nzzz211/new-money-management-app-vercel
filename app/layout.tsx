import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Roboto, Roboto_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/providers/theme-provider";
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
    default: "Money Tracker",
    template: "%s | Money Tracker",
  },
  description:
    "Lacak pengeluaran, atur anggaran, dan capai target tabungan Anda.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const cookieStore = await cookies();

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
        <ThemeProvider defaultTheme={defaultTheme}>{children}</ThemeProvider>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
