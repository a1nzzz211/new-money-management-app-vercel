import { ProfileMenu } from "@/components/layout/profile-menu";
import { CommandPalette } from "@/components/layout/command-palette";
import { QuickAddButton } from "@/components/layout/quick-add-button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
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
    <header className="z-30 flex min-h-14 shrink-0 items-center justify-between border-b bg-card/80 px-4 pt-[env(safe-area-inset-top)] backdrop-blur lg:px-6">
      <div className="flex items-center gap-2">
        {leftElement}
      </div>
      <div className="flex items-center gap-2" data-tour="nav-profile">
        <CommandPalette />
        <QuickAddButton />
        <ThemeToggle />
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
