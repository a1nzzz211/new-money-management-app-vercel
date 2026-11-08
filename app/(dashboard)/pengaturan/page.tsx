import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CalendarIcon, MailIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { getNotificationPreferences } from "@/lib/data";
import { getRates } from "@/lib/currency-server";
import { resolveAvatarUrl } from "@/lib/supabase/storage";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getServerI18n } from "@/lib/i18n/server";
import { AvatarUploader } from "@/components/settings/avatar-uploader";
import { PreferencesForm } from "@/components/settings/preferences-form";
import { ProfileForm } from "@/components/settings/profile-form";
import { GuideCard } from "@/components/settings/guide-card";
import { DataExportCard } from "@/components/settings/data-export-card";
import { NotificationSettingsCard } from "@/components/settings/notification-settings-card";
import { PruneDataCard } from "@/components/settings/prune-data-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t.settingsTitle,
    description: t.settingsDesc,
  };
}

export default async function PengaturanPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getProfile(supabase, user.id);
  const t = getDictionary(profile?.locale ?? "id");

  if (!profile) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t.settingsTitle}
          </h1>
        </div>
        <div className="rounded-xl border border-dashed bg-card/50 p-8 text-center text-sm text-muted-foreground">
          {t.profileNotFound}
        </div>
      </div>
    );
  }

  const [avatarUrl, rates, notificationPreferences] = await Promise.all([
    resolveAvatarUrl(supabase, profile.avatar_url),
    getRates(),
    getNotificationPreferences(supabase, user.id),
  ]);
  const locale = profile.locale;
  const name = profile.display_name ?? t.guest;
  const memberSince = new Intl.DateTimeFormat(
    locale === "en" ? "en-US" : "id-ID",
    { dateStyle: "long" },
  ).format(new Date(profile.created_at));

  return (
    <div className="flex flex-col gap-6">
      <div data-tour="pengaturan-header">
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {t.settingsTitle}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.settingsDesc}</p>
      </div>

      <div data-tour="pengaturan-guide">
        <GuideCard />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card data-tour="pengaturan-profile">
          <CardHeader>
            <CardTitle>{t.profile}</CardTitle>
            <CardDescription>{t.profileDesc}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <AvatarUploader
              name={name}
              avatarUrl={avatarUrl}
              locale={locale}
            />

            <div className="flex flex-col gap-2 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <MailIcon className="size-4 shrink-0" />
                <span className="truncate">
                  {profile.email ?? user.email ?? "-"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <CalendarIcon className="size-4 shrink-0" />
                <span>
                  {t.memberSince}: {memberSince}
                </span>
              </div>
            </div>

            <div className="border-t pt-4">
              <ProfileForm
                displayName={profile.display_name ?? ""}
                locale={locale}
              />
            </div>
          </CardContent>
        </Card>

        <Card data-tour="pengaturan-preferences">
          <CardHeader>
            <CardTitle>{t.preferences}</CardTitle>
            <CardDescription>{t.preferencesDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            <PreferencesForm
              locale={locale}
              theme={profile.theme}
              currency={profile.currency}
              rates={rates}
            />
          </CardContent>
        </Card>
      </div>

      <div data-tour="pengaturan-notifications">
        <NotificationSettingsCard
          initialDebtReminders={notificationPreferences.debt_reminders}
          initialLeadDays={notificationPreferences.debt_lead_days}
        />
      </div>

      <div data-tour="pengaturan-data">
        <DataExportCard />
      </div>

      <div data-tour="pengaturan-danger">
        <PruneDataCard locale={locale} />
      </div>
    </div>
  );
}
