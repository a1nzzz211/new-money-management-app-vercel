import type { Dictionary } from "@/lib/i18n/dictionaries";

/**
 * Dashboard widgets that users can hide from the shelf. Labels reuse the card
 * titles, so the dialog and the card never drift apart.
 *
 * Order is fixed by the dashboard composition. The stored layout keeps only the
 * hidden keys, so adding an `order` later needs no migration.
 */
export const DASHBOARD_WIDGETS = {
  trend: { labelKey: "dashCashFlowTrend" },
  categories: { labelKey: "expenseCategories" },
  recent: { labelKey: "recentTransactions" },
  budgets: { labelKey: "navBudgets" },
  goals: { labelKey: "goals" },
  accounts: { labelKey: "dashAccounts" },
  debt: { labelKey: "dashNextBill" },
} as const satisfies Record<string, { labelKey: keyof Dictionary }>;

export type DashboardWidgetKey = keyof typeof DASHBOARD_WIDGETS;

export const DASHBOARD_WIDGET_KEYS = Object.keys(
  DASHBOARD_WIDGETS,
) as DashboardWidgetKey[];

export function isDashboardWidgetKey(
  value: string,
): value is DashboardWidgetKey {
  return Object.prototype.hasOwnProperty.call(DASHBOARD_WIDGETS, value);
}

export type DashboardLayout = { hidden?: string[] };

/**
 * Hidden keys that are still in the registry, deduplicated. Stored layouts can
 * contain a widget that was renamed or retired; keeping it would make every
 * later save fail validation. The client starts from this, not raw storage.
 */
export function savedHiddenWidgets(
  layout: DashboardLayout | null | undefined,
): DashboardWidgetKey[] {
  return [...new Set((layout?.hidden ?? []).filter(isDashboardWidgetKey))];
}

/**
 * Hidden keys, ignoring unknown values from older or newer layouts. When the
 * shelf is off, nothing is hidden and the dashboard renders its default shape.
 */
export function hiddenDashboardWidgets(
  layout: DashboardLayout | null | undefined,
  shelfEnabled: boolean,
): Set<DashboardWidgetKey> {
  if (!shelfEnabled) return new Set();
  return new Set(savedHiddenWidgets(layout));
}
