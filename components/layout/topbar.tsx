import { ProfileMenu } from "@/components/layout/profile-menu";
import { GuideHelpButton } from "@/components/onboarding/guide-help-button";
import { NotificationBell } from "@/components/notifications/notification-bell";
import type { Notification, Profile } from "@/lib/types";

export function Topbar({
  profile,
  avatarUrl,
  notifications,
  unreadCount,
  leftElement,
}: {
  profile: Profile | null;
  avatarUrl: string | null;
  notifications: Notification[];
  unreadCount: number;
  leftElement?: React.ReactNode;
}) {
  return (
    <header className="flex min-h-14 shrink-0 items-center justify-between border-b px-4 pt-[env(safe-area-inset-top)] lg:px-6 bg-card/60 backdrop-blur">
      <div className="flex items-center gap-2">{leftElement}</div>
      <div className="flex items-center gap-2" data-tour="nav-profile">
        <NotificationBell
          notifications={notifications}
          unreadCount={unreadCount}
        />
        <GuideHelpButton />
        <ProfileMenu profile={profile} avatarUrl={avatarUrl} />
      </div>
    </header>
  );
}
