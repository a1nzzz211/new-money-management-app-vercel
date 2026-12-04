export type TransactionType = "income" | "expense" | "savings" | "debt";
export type CategoryKind = "income" | "expense" | "savings";
export type GoalStatus = "active" | "achieved" | "archived";
export type DebtStatus = "unpaid" | "paid";
export type DebtDirection = "payable" | "receivable";
export type SavingsFlow = "deposit" | "withdrawal";
export type DebtFlow = "proceeds" | "payment";
export type SavingsAccountType =
  | "bank"
  | "deposito"
  | "investment"
  | "cash"
  | "other";
export type BudgetMode = "flexible" | "strict";
export type BudgetLimitMode = "fixed" | "percent";

export const CURRENCY_CODES = ["IDR", "MYR", "USD", "EUR", "JPY", "CNY"] as const;
export type Currency = (typeof CURRENCY_CODES)[number];

export const APP_LOCALES = ["id", "en"] as const;
export type AppLocale = (typeof APP_LOCALES)[number];

export const THEME_MODES = ["system", "light", "dark"] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

export const FEATURE_STAGES = ["labs", "released", "retired"] as const;
export type FeatureStage = (typeof FEATURE_STAGES)[number];
export type FeatureEventKind =
  | "enabled"
  | "disabled"
  | "used"
  | "helpful"
  | "not_helpful";

export type Profile = {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  currency: Currency;
  locale: AppLocale;
  theme: ThemeMode;
  budget_mode: BudgetMode;
  onboarding_completed_at: string | null;
  getting_started_dismissed_at: string | null;
  /** Per-user Labs opt-ins. Only enabled keys are stored. */
  features: Record<string, boolean>;
  /** Dashboard shelf layout. Currently only `hidden`; `order` can be added later. */
  dashboard_layout: { hidden?: string[] };
  created_at: string;
};

export type Category = {
  id: string;
  user_id: string;
  name: string;
  kind: CategoryKind;
  color: string;
  icon: string | null;
  is_default: boolean;
  created_at: string;
};

export type Transaction = {
  id: string;
  user_id: string;
  category_id: string | null;
  type: TransactionType;
  amount: number;
  description: string | null;
  occurred_on: string; // ISO date (YYYY-MM-DD)
  savings_flow: SavingsFlow | null;
  debt_flow: DebtFlow | null;
  recurring_income_id: string | null;
  linked_transaction_id: string | null;
  created_at: string;
  // join
  category?: Category | null;
};

export type Budget = {
  id: string;
  user_id: string;
  category_id: string;
  month: string; // ISO date, first of month (YYYY-MM-01)
  limit_mode: BudgetLimitMode;
  limit_amount: number | null;
  limit_percent: number | null;
  enforcement: BudgetMode | null;
  created_at: string;
  category?: Category | null;
};

export type SavingsGoal = {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  deadline: string | null;
  status: GoalStatus;
  savings_account_id: string | null;
  created_at: string;
};

export type GoalContribution = {
  id: string;
  user_id: string;
  goal_id: string;
  transaction_id: string | null;
  savings_account_id: string | null;
  amount: number;
  contributed_on: string;
  created_at: string;
};

export type SavingsAccount = {
  id: string;
  user_id: string;
  category_id: string;
  name: string;
  account_type: SavingsAccountType;
  opening_balance: number;
  color: string;
  notes: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

export type SavingsAccountBalance = SavingsAccount & {
  balance: number;
  last_movement_on: string | null;
};

export type SavingsRule = {
  id: string;
  user_id: string;
  account_id: string;
  percent: number;
  is_active: boolean;
  auto_deposit: boolean;
  created_at: string;
  updated_at: string;
};

export type SavingsRuleSettlement = {
  id: string;
  user_id: string;
  rule_id: string;
  month: string; // YYYY-MM-01
  target_amount: number;
  settled_amount: number;
  last_transaction_id: string | null;
  created_at: string;
  updated_at: string;
};

export type MonthlyIncome = {
  kind: "income" | "expense";
  id: string;
  user_id: string;
  name: string;
  amount: number;
  category_id: string | null;
  day_of_month: number;
  start_month: string; // YYYY-MM-01
  end_month: string | null;
  is_active: boolean;
  auto_post: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Debt = {
  id: string;
  user_id: string;
  counterparty: string;
  amount: number;
  paid_amount: number;
  direction: DebtDirection;
  due_date: string; // ISO date (YYYY-MM-DD)
  notes: string | null;
  status: DebtStatus;
  source_transaction_id: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DebtPayment = {
  id: string;
  user_id: string;
  debt_id: string;
  amount: number;
  paid_on: string;
  notes: string | null;
  transaction_id: string | null;
  created_at: string;
};

export type DebtDigestItem = {
  id: string;
  counterparty: string;
  amount: number;
  due_date: string;
  days: number;
};

export type DebtDigestPayload = {
  count: number;
  debts: DebtDigestItem[];
};

export type NotificationType = "debt_digest";

export type Notification = {
  id: string;
  user_id: string;
  type: NotificationType;
  dedupe_key: string;
  payload: DebtDigestPayload;
  read_at: string | null;
  created_at: string;
};

export type NotificationPreference = {
  user_id: string;
  debt_reminders: boolean;
  debt_lead_days: number;
  updated_at: string;
};

// Minimal Supabase Database generic shape used by createServerClient<Database>.
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile>;
        Update: Partial<Profile>;
        Relationships: [];
      };
      categories: {
        Row: Category;
        Insert: Partial<Category>;
        Update: Partial<Category>;
        Relationships: [];
      };
      transactions: {
        Row: Transaction;
        Insert: Partial<Transaction>;
        Update: Partial<Transaction>;
        Relationships: [];
      };
      budgets: {
        Row: Budget;
        Insert: Partial<Budget>;
        Update: Partial<Budget>;
        Relationships: [];
      };
      savings_goals: {
        Row: SavingsGoal;
        Insert: Partial<SavingsGoal>;
        Update: Partial<SavingsGoal>;
        Relationships: [];
      };
      goal_contributions: {
        Row: GoalContribution;
        Insert: Partial<GoalContribution>;
        Update: Partial<GoalContribution>;
        Relationships: [];
      };
      savings_accounts: {
        Row: SavingsAccount;
        Insert: Partial<SavingsAccount>;
        Update: Partial<SavingsAccount>;
        Relationships: [];
      };
      savings_rules: {
        Row: SavingsRule;
        Insert: Partial<SavingsRule>;
        Update: Partial<SavingsRule>;
        Relationships: [];
      };
      savings_rule_settlements: {
        Row: SavingsRuleSettlement;
        Insert: Partial<SavingsRuleSettlement>;
        Update: Partial<SavingsRuleSettlement>;
        Relationships: [];
      };
      monthly_incomes: {
        Row: MonthlyIncome;
        Insert: Partial<MonthlyIncome>;
        Update: Partial<MonthlyIncome>;
        Relationships: [];
      };
      debts: {
        Row: Debt;
        Insert: Partial<Debt>;
        Update: Partial<Debt>;
        Relationships: [];
      };
      debt_payments: {
        Row: DebtPayment;
        Insert: Partial<DebtPayment>;
        Update: Partial<DebtPayment>;
        Relationships: [];
      };
      notifications: {
        Row: Notification;
        Insert: Partial<Notification>;
        Update: Partial<Notification>;
        Relationships: [];
      };
      notification_preferences: {
        Row: NotificationPreference;
        Insert: Partial<NotificationPreference>;
        Update: Partial<NotificationPreference>;
        Relationships: [];
      };
    };
    Views: {
      monthly_summary: {
        Row: {
          user_id: string;
          month: string;
          type: TransactionType;
          savings_flow: SavingsFlow | null;
          debt_flow: DebtFlow | null;
          total: number;
          count: number;
        };
        Relationships: [];
      };
      savings_account_balances: {
        Row: SavingsAccountBalance;
        Relationships: [];
      };
    };
    Functions: {
      contribute_to_goal: {
        Args: {
          p_goal_id: string;
          p_amount: number;
          p_contributed_on: string;
          p_account_id?: string | null;
          p_request_id?: string | null;
        };
        Returns: string;
      };
      create_savings_account: {
        Args: {
          p_name: string;
          p_account_type: string;
          p_opening_balance: number;
          p_color: string;
          p_request_id?: string | null;
          p_notes?: string | null;
        };
        Returns: string;
      };
      record_savings_entry: {
        Args: {
          p_account_id: string;
          p_amount: number;
          p_flow: string;
          p_occurred_on: string;
          p_description?: string | null;
          p_request_id?: string | null;
        };
        Returns: string;
      };
      settle_auto_savings: {
        Args: {
          p_rule_id: string;
          p_month: string;
          p_occurred_on: string;
          p_max_amount: number;
          p_description: string;
          p_manual?: boolean;
        };
        Returns: number;
      };
      record_debt: {
        Args: {
          p_counterparty: string;
          p_amount: number;
          p_due_date: string;
          p_notes: string;
          p_cash_in: boolean;
          p_request_id?: string | null;
        };
        Returns: string;
      };
      pay_debt: {
        Args: {
          p_debt_id: string;
          p_amount: number;
          p_paid_on: string;
          p_notes?: string | null;
          p_request_id?: string | null;
        };
        Returns: string;
      };
      delete_debt_payment: {
        Args: { p_payment_id: string };
        Returns: boolean;
      };
      delete_debt: {
        Args: { p_debt_id: string };
        Returns: boolean;
      };
      reopen_debt: {
        Args: { p_debt_id: string };
        Returns: boolean;
      };
      materialize_monthly_incomes: {
        Args: { p_month: string; p_include_manual?: boolean };
        Returns: number;
      };
    };
    Enums: Record<string, never>;
  };
}
