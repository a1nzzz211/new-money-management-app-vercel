export type TransactionType = "income" | "expense" | "savings";
export type CategoryKind = "income" | "expense" | "savings";
export type GoalStatus = "active" | "achieved" | "archived";
export type DebtStatus = "unpaid" | "paid";

export const CURRENCY_CODES = ["IDR", "MYR", "USD", "EUR", "JPY", "CNY"] as const;
export type Currency = (typeof CURRENCY_CODES)[number];

export const APP_LOCALES = ["id", "en"] as const;
export type AppLocale = (typeof APP_LOCALES)[number];

export const THEME_MODES = ["system", "light", "dark"] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

export type Profile = {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  currency: Currency;
  locale: AppLocale;
  theme: ThemeMode;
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
  created_at: string;
  // join
  category?: Category | null;
};

export type Budget = {
  id: string;
  user_id: string;
  category_id: string;
  month: string; // ISO date, first of month (YYYY-MM-01)
  limit_amount: number;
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
  created_at: string;
};

export type GoalContribution = {
  id: string;
  user_id: string;
  goal_id: string;
  transaction_id: string | null;
  amount: number;
  contributed_on: string;
  created_at: string;
};

export type Debt = {
  id: string;
  user_id: string;
  counterparty: string;
  amount: number;
  due_date: string; // ISO date (YYYY-MM-DD)
  notes: string | null;
  status: DebtStatus;
  paid_at: string | null;
  created_at: string;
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
      debts: {
        Row: Debt;
        Insert: Partial<Debt>;
        Update: Partial<Debt>;
        Relationships: [];
      };
    };
    Views: {
      monthly_summary: {
        Row: {
          user_id: string;
          month: string;
          type: TransactionType;
          total: number;
          count: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      contribute_to_goal: {
        Args: { p_goal_id: string; p_amount: number; p_contributed_on: string };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
  };
}
