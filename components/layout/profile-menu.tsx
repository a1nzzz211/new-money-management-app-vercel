"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toastError } from "@/components/providers/localized-toast";
import {
  BookOpenIcon,
  CheckIcon,
  FlaskConicalIcon,
  LogOutIcon,
  MoonIcon,
  SettingsIcon,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { LogoutConfirmDialog } from "@/components/layout/logout-confirm-dialog";
import { updateLocale, updateTheme } from "@/lib/actions/profile";
import { useI18n } from "@/components/providers/i18n-provider";
import { applyTheme } from "@/lib/theme-transition";
import type { AppLocale, Profile, ThemeMode } from "@/lib/types";

function initialsFor(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function ProfileMenu({
  profile,
  avatarUrl,
}: {
  profile: Profile | null;
  avatarUrl: string | null;
}) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [isPending, startTransition] = React.useTransition();
  const [logoutOpen, setLogoutOpen] = React.useState(false);

  const locale: AppLocale = profile?.locale ?? "id";
  const { t } = useI18n();
  const name = profile?.display_name ?? t.guest;
  const initials = initialsFor(name) || "A";
  const isDark = resolvedTheme === "dark";

  const changeLocale = (next: AppLocale) => {
    if (next === locale) return;

    startTransition(async () => {
      const result = await updateLocale(next);
      if (!result.ok) {
        toastError(result.error);
        return;
      }
      router.refresh();
    });
  };

  const changeTheme = (next: boolean) => {
    const value: ThemeMode = next ? "dark" : "light";
    applyTheme(value, setTheme);

    startTransition(async () => {
      const result = await updateTheme(value);
      if (!result.ok) {
        toastError(result.error);
        return;
      }
      router.refresh();
    });
  };

  const handleLogout = () => {
    setLogoutOpen(true);
  };

  return (
    <>
      <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full"
            aria-label={t.openMenu}
            title={name}
            disabled={isPending}
          />
        }
      >
        <Avatar size="sm">
          {avatarUrl ? <AvatarImage src={avatarUrl} alt={name} /> : null}
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64">
        <div className="px-2 py-1.5">
          <p className="truncate text-sm font-medium text-foreground">{name}</p>
          {profile?.email ? (
            <p className="truncate text-xs text-muted-foreground">
              {profile.email}
            </p>
          ) : null}
        </div>

        <DropdownMenuSeparator />

        <div className="flex items-center justify-between gap-2 px-1.5 py-1">
          <span className="flex min-w-0 items-center gap-1.5 text-sm">
            <MoonIcon className="size-4 shrink-0" />
            <span className="truncate">{t.darkMode}</span>
          </span>
          <Switch
            checked={isDark}
            onCheckedChange={changeTheme}
            disabled={isPending}
            aria-label={t.darkMode}
          />
        </div>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuLabel>{t.language}</DropdownMenuLabel>
          <DropdownMenuItem
            onClick={() => changeLocale("id")}
            disabled={isPending}
          >
            <span className="flex-1">{t.indonesian}</span>
            {locale === "id" ? <CheckIcon className="size-4" /> : null}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => changeLocale("en")}
            disabled={isPending}
          >
            <span className="flex-1">{t.english}</span>
            {locale === "en" ? <CheckIcon className="size-4" /> : null}
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem render={<Link href="/dashboard?panduan=1" />}>
          <BookOpenIcon />
          {t.guideMenu}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/pengaturan#labs" />}>
          <FlaskConicalIcon />
          {t.labs}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/pengaturan" />}>
          <SettingsIcon />
          {t.settings}
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onClick={handleLogout}
          disabled={isPending}
        >
          <LogOutIcon />
          {t.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
      </DropdownMenu>

      <LogoutConfirmDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        name={name}
        email={profile?.email ?? null}
        initials={initials}
      />
    </>
  );
}
