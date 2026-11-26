"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/actions/helpers";
import { enforceRateLimit } from "@/lib/actions/rate-limit";
import {
  notificationIdSchema,
  notificationPreferencesSchema,
  type ActionResult,
} from "@/lib/validation";

/** Mark one of the signed-in user's notifications as read. */
export async function markNotificationRead(id: string): Promise<ActionResult> {
  const parsed = notificationIdSchema.safeParse(id);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Notifikasi tidak ditemukan",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "notification-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", parsed.data)
    .eq("user_id", user.id)
    .is("read_at", null);

  if (error) {
    return { ok: false, error: "Gagal memperbarui notifikasi" };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Mark every notification for the signed-in user as read. */
export async function markAllNotificationsRead(): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "notification-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);

  if (error) {
    return { ok: false, error: "Gagal memperbarui notifikasi" };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Save the per-user in-app notification preferences. */
export async function updateNotificationPreferences(input: {
  debtReminders: boolean;
  debtLeadDays: number;
}): Promise<ActionResult> {
  const parsed = notificationPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Preferensi notifikasi tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "notification-write", 120, 60);
  if (!rateLimit.ok) return rateLimit;

  const { error } = await supabase.from("notification_preferences").upsert(
    {
      user_id: user.id,
      debt_reminders: parsed.data.debtReminders,
      debt_lead_days: parsed.data.debtLeadDays,
    },
    { onConflict: "user_id" },
  );

  if (error) {
    return {
      ok: false,
      error: "Gagal menyimpan preferensi notifikasi",
    };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}
