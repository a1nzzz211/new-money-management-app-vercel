// Watermark: © 2026 a1nzzz211 — https://github.com/a1nzzz211
import type { Metadata } from "next";
import { LoginPanel } from "@/components/auth/login-panel";
import { SiteFooter } from "@/components/layout/site-footer";
import { getServerI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return { title: t.signIn };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const params = await searchParams;
  const { locale } = await getServerI18n();

  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-12">
        <LoginPanel deleted={params.deleted === "1"} locale={locale} />
      </main>
      <SiteFooter />
    </div>
  );
}
