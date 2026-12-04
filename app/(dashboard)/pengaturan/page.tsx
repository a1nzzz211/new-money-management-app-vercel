import type { Metadata } from "next";
import { CalendarIcon, MailIcon } from "lucide-react";
import {
  BellIcon,
  DatabaseIcon,
  FlaskConicalIcon,
  SlidersHorizontalIcon,
  TagsIcon,
  UserIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  getCategoryUsageCounts,
  listCategories,
  listMonthlyIncomes,
} from "@/lib/data";
import { getNotificationPreferences } from "@/lib/data";
import { getRates } from "@/lib/currency-server";
import { resolveAvatarUrl } from "@/lib/supabase/storage";
import { tanggalPendekWaktu } from "@/lib/format";
import { getDashboardI18n } from "@/lib/i18n/server";
import { PageHeader } from "@/components/shared/page-header";
import { AvatarUploader } from "@/components/settings/avatar-uploader";
import { PreferencesForm } from "@/components/settings/preferences-form";
import { ProfileForm } from "@/components/settings/profile-form";
import { GuideCard } from "@/components/settings/guide-card";
import { DataExportCard } from "@/components/settings/data-export-card";
import { LabsCard } from "@/components/settings/labs-card";
import { NotificationSettingsCard } from "@/components/settings/notification-settings-card";
import { PruneDataCard } from "@/components/settings/prune-data-card";
import { CategoryList } from "@/components/categories/category-list";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDashboardI18n();
  return {
    title: t.settingsTitle,
    description: t.settingsDesc,
  };
}

export default async function PengaturanPage() {
  const supabase = await createClient();
  const { locale, t, profile } = await getDashboardI18n();

  if (!profile) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title={t.settingsTitle}
          tour="pengaturan-header"
        />
        <div className="rounded-xl border border-dashed bg-card/50 p-8 text-center text-sm text-muted-foreground">
          {t.profileNotFound}
        </div>
      </div>
    );
  }

  const [
    avatarUrl,
    rates,
    notificationPreferences,
    featureVotes,
    categories,
    schedules,
  ] = await Promise.all([
    resolveAvatarUrl(supabase, profile.avatar_url),
    getRates(),
    getNotificationPreferences(supabase, profile.id),
    supabase
      .from("feature_events")
      .select("feature_key, kind")
      .eq("user_id", profile.id)
      .in("kind", ["helpful", "not_helpful"]),
    listCategories(supabase),
    listMonthlyIncomes(supabase),
  ]);

  const votes = Object.fromEntries(
    (
      (featureVotes.data as
        | Array<{ feature_key: string; kind: "helpful" | "not_helpful" }>
        | null) ?? []
    ).map((row) => [row.feature_key, row.kind]),
  ) as Record<string, "helpful" | "not_helpful">;
  const usageCounts = await getCategoryUsageCounts(
    supabase,
    categories.map((category) => category.id),
  );
  const scheduleCounts: Record<string, number> = {};
  for (const schedule of schedules) {
    if (!schedule.category_id) continue;
    scheduleCounts[schedule.category_id] =
      (scheduleCounts[schedule.category_id] ?? 0) + 1;
  }
  const name = profile.display_name ?? t.guest;
  const memberSince = tanggalPendekWaktu(profile.created_at, locale);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.settingsTitle}
        description={t.settingsDesc}
        tour="pengaturan-header"
      />

      <div className="grid gap-6 lg:grid-cols-[190px_minmax(0,1fr)] lg:items-start">
        <nav
          aria-label={t.settingsTitle}
          className="flex gap-1 overflow-x-auto rounded-xl border bg-card p-1 lg:sticky lg:top-4 lg:flex-col lg:overflow-visible"
        >
          {[
            { href: "#profile", label: t.profile, icon: UserIcon },
            {
              href: "#preferences",
              label: t.preferences,
              icon: SlidersHorizontalIcon,
            },
            {
              href: "#notifications",
              label: t.notifSettingsTitle,
              icon: BellIcon,
            },
            { href: "#labs", label: t.labs, icon: FlaskConicalIcon },
            { href: "#kategori", label: t.categoriesTitle, icon: TagsIcon },
            { href: "#data", label: t.dataDownloadTitle, icon: DatabaseIcon },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.href}
                href={item.href}
                className="flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Icon className="size-3.5" />
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex min-w-0 flex-col gap-6">
      <div data-tour="pengaturan-guide">
        <GuideCard />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          id="profile"
          className="relative scroll-mt-6 overflow-hidden"
          data-tour="pengaturan-profile"
        >
          <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-brand" />
          <CardHeader>
            <CardTitle>{t.profile}</CardTitle>
            <CardDescription>{t.profileDesc}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <AvatarUploader name={name} avatarUrl={avatarUrl} />

            <div className="flex flex-col gap-2 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <MailIcon className="size-4 shrink-0" />
                <span className="truncate">
                  {profile.email ?? "-"}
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
              <ProfileForm displayName={profile.display_name ?? ""} />
            </div>
          </CardContent>
        </Card>

        <Card
          id="preferences"
          className="relative scroll-mt-6 overflow-hidden"
          data-tour="pengaturan-preferences"
        >
          <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-info" />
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

      <div id="notifications" className="scroll-mt-6" data-tour="pengaturan-notifications">
        <NotificationSettingsCard
          initialDebtReminders={notificationPreferences.debt_reminders}
          initialLeadDays={notificationPreferences.debt_lead_days}
        />
      </div>

      <div id="labs" className="scroll-mt-24">
        <Card className="relative overflow-hidden">
          <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-brand" />
          <CardHeader>
            <CardTitle>{t.labs}</CardTitle>
            <CardDescription>{t.labsDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            <LabsCard features={profile.features ?? {}} votes={votes} />
          </CardContent>
        </Card>
      </div>

      <div id="kategori" className="scroll-mt-24">
        <Card className="relative overflow-hidden">
          <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-warning" />
          <CardHeader>
            <CardTitle>{t.categoriesTitle}</CardTitle>
            <CardDescription>{t.categoriesDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryList
              categories={categories}
              usageCounts={usageCounts}
              scheduleCounts={scheduleCounts}
              locale={locale}
            />
          </CardContent>
        </Card>
      </div>

      <div id="data" className="scroll-mt-6" data-tour="pengaturan-data">
        <DataExportCard />
      </div>

      <div data-tour="pengaturan-danger">
        <PruneDataCard />
      </div>
        </div>
      </div>
    </div>
  );
}
