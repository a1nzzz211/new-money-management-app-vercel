import type { createClient } from "@/lib/supabase/server";
import type {
  Debt,
  DebtDigestItem,
  DebtDigestPayload,
  Notification,
} from "@/lib/types";
import { debtRemaining, daysUntilDue } from "@/lib/analytics";
import {
  countUnreadNotifications,
  getNotificationPreferences,
  listDebts,
  listNotifications,
} from "@/lib/data";
import { hariIni } from "@/lib/format";

type Client = Awaited<ReturnType<typeof createClient>>;

export const DEBT_DIGEST_TYPE = "debt_digest" as const;
export const DEFAULT_DEBT_LEAD_DAYS = 3;
export const DEBT_DIGEST_PAYLOAD_LIMIT = 5;

/** One reminder digest per user per day. */
export function debtDigestKey(today: string): string {
  return `${DEBT_DIGEST_TYPE}:${today}`;
}

/**
 * A debt belongs in the reminder window when its due date is within the lead
 * window or already overdue. `daysUntilDue` is negative for overdue debts.
 */
export function isWithinDebtReminderWindow(
  dueDate: string,
  today: string,
  leadDays: number,
): boolean {
  return daysUntilDue(dueDate, today) <= leadDays;
}

/** Most urgent first, capped for the notification payload. */
export function buildDebtDigestPayload(
  debts: Array<
    Pick<
      Debt,
      "id" | "status" | "counterparty" | "amount" | "paid_amount" | "due_date"
    >
  >,
  today: string,
): DebtDigestPayload {
  const items = debts
    .filter((debt) => debt.status === "unpaid")
    .map<DebtDigestItem>((debt) => ({
      id: debt.id,
      counterparty: debt.counterparty,
      amount: debtRemaining(debt),
      due_date: debt.due_date,
      days: daysUntilDue(debt.due_date, today),
    }))
    .sort(
      (a, b) =>
        a.days - b.days || a.due_date.localeCompare(b.due_date),
    );

  return {
    count: items.length,
    debts: items.slice(0, DEBT_DIGEST_PAYLOAD_LIMIT),
  };
}

/**
 * Create today's debt digest if any unpaid debt is due or overdue.
 * Best-effort: notification failures must never break a page render.
 */
export async function syncDebtNotifications(
  client: Client,
  userId: string,
): Promise<void> {
  try {
    const preferences = await getNotificationPreferences(client, userId);
    if (!preferences.debt_reminders) return;

    const today = hariIni();
    const debts = await listDebts(client, {
      userId,
      status: "unpaid",
      direction: "payable",
    });
    const due = debts.filter((debt) =>
      isWithinDebtReminderWindow(
        debt.due_date,
        today,
        preferences.debt_lead_days,
      ),
    );
    if (due.length === 0) return;

    await client.from("notifications").upsert(
      {
        user_id: userId,
        type: DEBT_DIGEST_TYPE,
        dedupe_key: debtDigestKey(today),
        payload: buildDebtDigestPayload(due, today),
      },
      {
        onConflict: "user_id,dedupe_key",
        ignoreDuplicates: true,
      },
    );
  } catch {
    // Notifications are optional; keep the dashboard usable if the
    // migration has not been applied yet.
  }
}

/** Sync, then return what the bell needs. */
export async function getNotificationSnapshot(
  client: Client,
  userId: string,
): Promise<{ notifications: Notification[]; unreadCount: number }> {
  await syncDebtNotifications(client, userId);

  try {
    const [notifications, unreadCount] = await Promise.all([
      listNotifications(client, userId),
      countUnreadNotifications(client, userId),
    ]);
    return { notifications, unreadCount };
  } catch {
    return { notifications: [], unreadCount: 0 };
  }
}
