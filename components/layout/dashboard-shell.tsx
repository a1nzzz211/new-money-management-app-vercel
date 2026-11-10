"use client";

import * as React from "react";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { MotionProvider } from "@/components/motion/motion-provider";
import { Topbar } from "@/components/layout/topbar";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { MenuIcon } from "lucide-react";
import type { Notification, Profile } from "@/lib/types";

interface DashboardShellProps {
  profile: Profile | null;
  avatarUrl: string | null;
  notifications: Notification[];
  unreadCount: number;
  children: React.ReactNode;
}

/** Android-friendly edge swipe: start near the left edge and drag right. */
const SWIPE_OPEN_EDGE = 40;
const SWIPE_OPEN_DISTANCE = 56;

export function DashboardShell({
  profile,
  avatarUrl,
  notifications,
  unreadCount,
  children,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useI18n();
  const mainRef = React.useRef<HTMLElement | null>(null);
  const touchStart = React.useRef<{ x: number; y: number } | null>(null);

  // The shell scrolls inside <main>, so route changes need to reset that box.
  React.useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  React.useEffect(() => {
    if (mobileOpen) return;

    function handleStart(event: TouchEvent) {
      if (event.touches.length !== 1) return;
      if (window.innerWidth >= 768) return;

      const touch = event.touches[0];
      if (touch.clientX > SWIPE_OPEN_EDGE) return;

      touchStart.current = { x: touch.clientX, y: touch.clientY };
    }

    function handleMove(event: TouchEvent) {
      const start = touchStart.current;
      if (!start) return;

      const touch = event.touches[0];
      if (!touch) return;

      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;

      // Cancel unless the gesture is clearly horizontal and moving right.
      if (dx <= 0 || Math.abs(dy) > dx) {
        touchStart.current = null;
        return;
      }

      if (dx >= SWIPE_OPEN_DISTANCE) {
        touchStart.current = null;
        if (event.cancelable) event.preventDefault();
        setMobileOpen(true);
      }
    }

    function handleEnd() {
      touchStart.current = null;
    }

    document.addEventListener("touchstart", handleStart, { passive: true });
    document.addEventListener("touchmove", handleMove, { passive: false });
    document.addEventListener("touchend", handleEnd, { passive: true });
    document.addEventListener("touchcancel", handleEnd, { passive: true });

    return () => {
      document.removeEventListener("touchstart", handleStart);
      document.removeEventListener("touchmove", handleMove);
      document.removeEventListener("touchend", handleEnd);
      document.removeEventListener("touchcancel", handleEnd);
    };
  }, [mobileOpen]);

  return (
    <MotionProvider>
      <div className="fixed inset-0 flex overflow-hidden bg-muted/20 app-shell">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-60 flex-col overflow-y-auto border-r bg-card px-4 py-6 shrink-0" data-tour="nav-sidebar">
        <SidebarNav layoutId="app-sidebar-desktop" />
      </aside>

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-72 p-4 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]"
        >
          <SheetHeader className="p-0 mb-4">
            <SheetTitle className="sr-only">{t.navSheetTitle}</SheetTitle>
            <SheetDescription className="sr-only">
              {t.navSheetDesc}
            </SheetDescription>
          </SheetHeader>
          <SidebarNav
            onNavigate={() => setMobileOpen(false)}
            layoutId="app-sidebar-mobile"
          />
        </SheetContent>
      </Sheet>

      {/* Content wrapper */}
      <div className="flex flex-1 flex-col min-w-0 min-h-0">
        <Topbar
          profile={profile}
          avatarUrl={avatarUrl}
          notifications={notifications}
          unreadCount={unreadCount}
          leftElement={
            <Button
              variant="ghost"
              size="icon-sm"
              className="md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label={t.openNavigation}
              data-tour="nav-mobile"
            >
              <MenuIcon className="size-5" />
            </Button>
          }
        />
        <main
          ref={mainRef}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        >
          <div
            key={pathname}
            className="flex-1 animate-page-content p-4 sm:p-6 lg:p-8"
          >
            {children}
          </div>
          <SiteFooter variant="app" />
        </main>
      </div>
      </div>
    </MotionProvider>
  );
}
