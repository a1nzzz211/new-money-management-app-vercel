import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { resolveAvatarUrl } from "@/lib/supabase/storage";
import { getRates } from "@/lib/currency-server";
import { CurrencyProvider } from "@/components/providers/currency-provider";
import { FeatureProvider } from "@/components/providers/feature-provider";
import { I18nProvider } from "@/components/providers/i18n-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { GuideProvider } from "@/components/onboarding/guide-provider";
import { getNotificationSnapshot } from "@/lib/notifications";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getProfile(supabase, user.id);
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
      <I18nProvider locale={profile?.locale ?? "id"}>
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
