import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/data";
import { resolveAvatarUrl } from "@/lib/supabase/storage";
import { DashboardShell } from "@/components/layout/dashboard-shell";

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
  const avatarUrl = await resolveAvatarUrl(supabase, profile?.avatar_url);

  return (
    <DashboardShell profile={profile} avatarUrl={avatarUrl}>
      {children}
    </DashboardShell>
  );
}
