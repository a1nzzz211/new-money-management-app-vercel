import { z } from "zod";
import {
  DASHBOARD_WIDGET_KEYS,
  type DashboardWidgetKey,
} from "@/lib/dashboard-widgets";
import { FEATURE_KEYS, type FeatureKey } from "@/lib/features";
import {
  APP_LOCALES,
  CURRENCY_CODES,
  THEME_MODES,
  type BudgetLimitMode,
  type FeatureEventKind,
} from "@/lib/types";

/** Category-based transaction kinds shown in the transaction form. */
export const TRANSACTION_TYPES = ["income", "expense", "savings"] as const;
/** Every ledger type, including non-category debt flows. */
export const TRANSACTION_FILTER_TYPES = [
  "income",
  "expense",
  "savings",
  "debt",
] as const;
export const CATEGORY_KINDS = ["income", "expense", "savings"] as const;
export const GOAL_STATUSES = ["active", "achieved", "archived"] as const;
export const DEBT_STATUSES = ["unpaid", "paid"] as const;
export const DEBT_DIRECTIONS = ["payable", "receivable"] as const;
export const SAVINGS_ACCOUNT_TYPES = [
  "bank",
  "deposito",
  "investment",
  "cash",
  "other",
] as const;
export const SAVINGS_FLOWS = ["deposit", "withdrawal"] as const;
export const BUDGET_MODES = ["flexible", "strict"] as const;
export const BUDGET_LIMIT_MODES = ["fixed", "percent"] as const;

/** Avatar upload limits, shared by the client input and the server action. */
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

/** Predefined colors for categories (hex). */
export const CATEGORY_COLORS = [
  "#ef4444", // red
  "#f97316", // orange
  "#eab308", // yellow
  "#22c55e", // green
  "#14b8a6", // teal
  "#3b82f6", // blue
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#6b7280", // gray
] as const;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal harus berformat YYYY-MM-DD");

const monthKey = z
  .string()
  .regex(/^\d{4}-\d{2}$/, "Bulan harus berformat YYYY-MM");

const requestId = z.string().uuid().optional();

const positiveAmount = z.coerce
  .number({ message: "Nominal harus angka" })
  .positive("Nominal harus lebih dari 0")
  .max(1_000_000_000_000, "Nominal terlalu besar");

export const transactionSchema = z.object({
  id: z.string().uuid().optional(),
  type: z.enum(TRANSACTION_TYPES, { message: "Jenis transaksi tidak valid" }),
  categoryId: z.string().uuid({ message: "Pilih kategori" }),
  amount: positiveAmount,
  description: z
    .string()
    .trim()
    .max(200, "Maksimal 200 karakter")
    .optional()
    .or(z.literal("")),
  occurredOn: isoDate,
  savingsFlow: z.enum(SAVINGS_FLOWS).optional(),
  savingsAccountId: z.string().uuid().optional(),
  requestId,
});
export type TransactionFormValues = z.infer<typeof transactionSchema>;

export const categorySchema = z.object({
  id: z.string().uuid().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Nama kategori wajib diisi")
    .max(50, "Maksimal 50 karakter"),
  kind: z.enum(CATEGORY_KINDS, { message: "Jenis kategori tidak valid" }),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna tidak valid"),
  requestId,
});
export type CategoryFormValues = z.infer<typeof categorySchema>;

export const budgetSchema = z
  .object({
    id: z.string().uuid().optional(),
    categoryId: z.string().uuid({ message: "Pilih kategori" }),
    month: monthKey,
    limitMode: z
      .enum(BUDGET_LIMIT_MODES, { message: "Mode anggaran tidak valid" })
      .default("fixed"),
    limitAmount: z.coerce.number().positive().max(1_000_000_000_000).optional(),
    limitPercent: z.coerce.number().positive().max(100).optional(),
    enforcement: z.enum(BUDGET_MODES).nullable().optional(),
    requestId,
  })
  .superRefine((values, ctx) => {
    if (values.limitMode === "fixed") {
      if (!values.limitAmount || values.limitAmount <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["limitAmount"],
          message: "Nominal anggaran harus lebih dari 0",
        });
      }
    } else if (!values.limitPercent || values.limitPercent <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["limitPercent"],
        message: "Persentase anggaran harus lebih dari 0",
      });
    }
  });
export type BudgetFormValues = z.infer<typeof budgetSchema>;

export const budgetUpdateSchema = z
  .object({
    limitMode: z
      .enum(BUDGET_LIMIT_MODES, { message: "Mode anggaran tidak valid" })
      .default("fixed"),
    limitAmount: z.coerce.number().positive().max(1_000_000_000_000).optional(),
    limitPercent: z.coerce.number().positive().max(100).optional(),
    enforcement: z.enum(BUDGET_MODES).nullable().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.limitMode === "fixed") {
      if (!values.limitAmount || values.limitAmount <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["limitAmount"],
          message: "Nominal anggaran harus lebih dari 0",
        });
      }
    } else if (!values.limitPercent || values.limitPercent <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["limitPercent"],
        message: "Persentase anggaran harus lebih dari 0",
      });
    }
  });
export type BudgetUpdateValues = z.infer<typeof budgetUpdateSchema>;

export const budgetModeSchema = z.enum(BUDGET_MODES, {
  message: "Mode anggaran tidak valid",
});

export const goalSchema = z.object({
  id: z.string().uuid().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Nama Target wajib diisi")
    .max(80, "Maksimal 80 karakter"),
  targetAmount: positiveAmount,
  deadline: isoDate.optional().or(z.literal("")),
  savingsAccountId: z.string().uuid().optional().or(z.literal("")),
  requestId,
});
export type GoalFormValues = z.infer<typeof goalSchema>;

export const debtSchema = z.object({
  id: z.string().uuid().optional(),
  direction: z.enum(DEBT_DIRECTIONS).default("payable"),
  counterparty: z
    .string()
    .trim()
    .min(1, "Nama pihak wajib diisi")
    .max(120, "Maksimal 120 karakter"),
  amount: positiveAmount,
  dueDate: isoDate,
  notes: z
    .string()
    .trim()
    .max(500, "Maksimal 500 karakter")
    .optional()
    .or(z.literal("")),
  /** Record loan proceeds as a cash-in debt transaction. */
  cashIn: z.boolean().optional().default(false),
  requestId,
});
export type DebtFormValues = z.infer<typeof debtSchema>;

export const debtStatusSchema = z.enum(DEBT_STATUSES, {
  message: "Status hutang/piutang tidak valid",
});

export const debtPaymentSchema = z.object({
  debtId: z.string().uuid({ message: "Pilih hutang/piutang" }),
  amount: positiveAmount,
  paidOn: isoDate,
  notes: z
    .string()
    .trim()
    .max(500, "Maksimal 500 karakter")
    .optional()
    .or(z.literal("")),
  requestId,
});
export type DebtPaymentFormValues = z.infer<typeof debtPaymentSchema>;

export const contributionSchema = z.object({
  goalId: z.string().uuid({ message: "Pilih Target" }),
  amount: positiveAmount,
  contributedOn: isoDate,
  savingsAccountId: z.string().uuid().optional().or(z.literal("")),
  requestId,
});
export type ContributionFormValues = z.infer<typeof contributionSchema>;

export const savingsAccountSchema = z.object({
  id: z.string().uuid().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Nama rekening wajib diisi")
    .max(80, "Maksimal 80 karakter"),
  accountType: z.enum(SAVINGS_ACCOUNT_TYPES, {
    message: "Jenis rekening tidak valid",
  }),
  openingBalance: z.coerce
    .number({ message: "Saldo awal harus angka" })
    .min(0, "Saldo awal tidak boleh negatif")
    .max(1_000_000_000_000, "Nominal terlalu besar"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna tidak valid"),
  notes: z
    .string()
    .trim()
    .max(500, "Maksimal 500 karakter")
    .optional()
    .or(z.literal("")),
  requestId,
});
export type SavingsAccountFormValues = z.infer<typeof savingsAccountSchema>;

export const savingsEntrySchema = z.object({
  accountId: z.string().uuid({ message: "Pilih rekening tabungan" }),
  amount: positiveAmount,
  flow: z.enum(SAVINGS_FLOWS, { message: "Jenis transaksi tidak valid" }),
  occurredOn: isoDate,
  description: z
    .string()
    .trim()
    .max(200, "Maksimal 200 karakter")
    .optional()
    .or(z.literal("")),
  requestId,
});
export type SavingsEntryFormValues = z.infer<typeof savingsEntrySchema>;

export const savingsRuleSchema = z.object({
  accountId: z.string().uuid({ message: "Pilih rekening tabungan" }),
  percent: z.coerce
    .number({ message: "Persentase harus angka" })
    .gt(0, "Persentase harus lebih dari 0")
    .max(100, "Persentase maksimal 100"),
  autoDeposit: z.boolean().default(true),
});
export type SavingsRuleFormValues = z.infer<typeof savingsRuleSchema>;

export const monthlyIncomeSchema = z
  .object({
    id: z.string().uuid().optional(),
    kind: z.enum(["income", "expense"]).default("income"),
    name: z
      .string()
      .trim()
      .min(1, "Nama pemasukan wajib diisi")
      .max(120, "Maksimal 120 karakter"),
    amount: positiveAmount,
    categoryId: z.string().uuid({ message: "Pilih kategori pemasukan" }),
    dayOfMonth: z.coerce
      .number({ message: "Tanggal harus angka" })
      .int("Tanggal harus bilangan bulat")
      .min(1, "Tanggal minimal 1")
      .max(31, "Tanggal maksimal 31"),
    startMonth: monthKey,
    endMonth: monthKey.optional().or(z.literal("")),
    isActive: z.boolean().default(true),
    autoPost: z.boolean().default(true),
    notes: z
      .string()
      .trim()
      .max(500, "Maksimal 500 karakter")
      .optional()
      .or(z.literal("")),
    requestId,
  })
  .superRefine((values, ctx) => {
    if (values.endMonth && values.endMonth < values.startMonth) {
      ctx.addIssue({
        code: "custom",
        path: ["endMonth"],
        message: "Bulan selesai tidak boleh sebelum bulan mulai",
      });
    }
  });
export type MonthlyIncomeFormValues = z.infer<typeof monthlyIncomeSchema>;

export const budgetModeFormSchema = z.object({
  mode: budgetModeSchema,
});

export const currencySchema = z.enum(CURRENCY_CODES, {
  message: "Mata uang tidak valid",
});
export const localeSchema = z.enum(APP_LOCALES, {
  message: "Bahasa tidak valid",
});
export const themeSchema = z.enum(THEME_MODES, {
  message: "Tema tidak valid",
});

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Nama tampilan wajib diisi")
    .max(80, "Maksimal 80 karakter"),
});
export type ProfileFormValues = z.infer<typeof profileSchema>;

export const preferencesSchema = z.object({
  locale: localeSchema,
  theme: themeSchema,
  currency: currencySchema,
});
export type PreferencesFormValues = z.infer<typeof preferencesSchema>;

export const passwordLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Ketik email Anda")
    .email("Format email tidak valid"),
  password: z
    .string()
    .min(1, "Ketik kata sandi Anda")
    .max(200, "Kata sandi terlalu panjang"),
});

export type PasswordLoginInput = z.infer<typeof passwordLoginSchema>;

export const deleteAccountSchema = z.object({
  confirmation: z
    .string()
    .trim()
    .min(1, "Ketik email akun Anda untuk mengonfirmasi"),
});
export type DeleteAccountFormValues = z.infer<typeof deleteAccountSchema>;

export const pruneDataSchema = z.object({
  challenge: z
    .string()
    .trim()
    .min(4, "Kode konfirmasi tidak valid")
    .max(12, "Kode konfirmasi tidak valid")
    .regex(/^[A-Za-z0-9]+$/, "Kode konfirmasi tidak valid"),
});
export type PruneDataFormValues = z.infer<typeof pruneDataSchema>;

export const notificationIdSchema = z
  .string()
  .uuid({ message: "Notifikasi tidak ditemukan" });

export const notificationPreferencesSchema = z.object({
  debtReminders: z.boolean(),
  debtLeadDays: z.coerce
    .number({ message: "Preferensi notifikasi tidak valid" })
    .int("Preferensi notifikasi tidak valid")
    .min(0, "Preferensi notifikasi tidak valid")
    .max(30, "Preferensi notifikasi tidak valid"),
});
export type NotificationPreferencesValues = z.infer<
  typeof notificationPreferencesSchema
>;

const featureKeySchema = z.enum(
  FEATURE_KEYS as [FeatureKey, ...FeatureKey[]],
  { message: "Fitur tidak dikenal" },
);

export const FEATURE_EVENT_KINDS = [
  "enabled",
  "disabled",
  "used",
  "helpful",
  "not_helpful",
] as const satisfies readonly FeatureEventKind[];

export const featureToggleSchema = z.object({
  key: featureKeySchema,
  enabled: z.boolean({ message: "Nilai fitur tidak valid" }),
});
export type FeatureToggleInput = z.infer<typeof featureToggleSchema>;

export const featureEventSchema = z.object({
  key: featureKeySchema,
  kind: z.enum(FEATURE_EVENT_KINDS, { message: "Jenis masukan tidak valid" }),
  note: z
    .string()
    .trim()
    .max(500, "Catatan terlalu panjang")
    .optional(),
});
export type FeatureEventInput = z.infer<typeof featureEventSchema>;

const dashboardWidgetKeySchema = z.enum(
  DASHBOARD_WIDGET_KEYS as [DashboardWidgetKey, ...DashboardWidgetKey[]],
  { message: "Widget dasbor tidak dikenal" },
);

export const dashboardLayoutSchema = z.object({
  hidden: z
    .array(dashboardWidgetKeySchema, {
      message: "Widget dasbor tidak valid",
    })
    .max(DASHBOARD_WIDGET_KEYS.length, "Terlalu banyak widget")
    .refine(
      (keys) => new Set(keys).size === keys.length,
      "Widget dasbor duplikat",
    ),
});
export type DashboardLayoutInput = z.infer<typeof dashboardLayoutSchema>;

export function isPercentBudget(mode: BudgetLimitMode): boolean {
  return mode === "percent";
}

/** Shape returned by every server action. */
export type ActionResult = { ok: true } | { ok: false; error: string };
