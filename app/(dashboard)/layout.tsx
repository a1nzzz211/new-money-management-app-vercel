import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth/current";
import { resolveAvatarUrl } from "@/lib/supabase/storage";
import { getRates } from "@/lib/currency-server";
import { CurrencyProvider } from "@/components/providers/currency-provider";
import { FeatureProvider } from "@/components/providers/feature-provider";
import { I18nProvider } from "@/components/providers/i18n-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { GuideProvider } from "@/components/onboarding/guide-provider";
import { getNotificationSnapshot } from "@/lib/notifications";
import { getDashboardI18n } from "@/lib/i18n/server";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { supabase, user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const { locale, t } = await getDashboardI18n();
  const [avatarUrl, rates, notificationSnapshot] = await Promise.all([
    resolveAvatarUrl(supabase, profile?.avatar_url),
    getRates(),
    getNotificationSnapshot(supabase, user.id),
  ]);

  return (
    <CurrencyProvider
      currency={profile?.currency ?? "IDR"}
      locale={profile?.locale ?? "id"}
      rates={rates}
    >
      <I18nProvider locale={locale} dictionary={t}>
        <FeatureProvider features={profile?.features ?? {}}>
          <GuideProvider initialOpen={!profile?.onboarding_completed_at}>
            <DashboardShell
              profile={profile}
              avatarUrl={avatarUrl}
              notifications={notificationSnapshot.notifications}
              unreadCount={notificationSnapshot.unreadCount}
            >
              {children}
            </DashboardShell>
          </GuideProvider>
        </FeatureProvider>
      </I18nProvider>
    </CurrencyProvider>
  );
}
