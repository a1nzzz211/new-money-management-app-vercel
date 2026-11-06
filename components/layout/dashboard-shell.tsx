"use client";

import * as React from "react";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Topbar } from "@/components/layout/topbar";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { MenuIcon } from "lucide-react";
import type { Profile } from "@/lib/types";

interface DashboardShellProps {
  profile: Profile | null;
  avatarUrl: string | null;
  children: React.ReactNode;
}

export function DashboardShell({
  profile,
  avatarUrl,
  children,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen w-full bg-muted/20">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r bg-card px-4 py-6 shrink-0" data-tour="nav-sidebar">
        <SidebarNav />
      </aside>

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-72 p-4 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]"
        >
          <SheetHeader className="p-0 mb-4">
            <SheetTitle className="sr-only">Navigasi</SheetTitle>
            <SheetDescription className="sr-only">
              Menu navigasi aplikasi Ainzz&apos;s Planner
            </SheetDescription>
          </SheetHeader>
          <SidebarNav onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Content wrapper */}
      <div className="flex flex-1 flex-col min-w-0">
        <Topbar
          profile={profile}
          avatarUrl={avatarUrl}
          leftElement={
            <Button
              variant="ghost"
              size="icon-sm"
              className="md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka navigasi"
              data-tour="nav-mobile"
            >
              <MenuIcon className="size-5" />
            </Button>
          }
        />
        <main className="flex flex-1 flex-col p-4 sm:p-6 lg:p-8">
          <div key={pathname} className="flex-1 animate-page-content">
            {children}
          </div>
          <SiteFooter className="mt-8 border-t-0" />
        </main>
      </div>
    </div>
  );
}
