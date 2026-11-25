import type { Category } from "@/lib/types";
import type {
  BudgetWithCategory,
  TransactionWithCategory,
} from "@/lib/data";

export function makeCategory(
  overrides: Partial<Category> = {},
): Category {
  return {
    id: "category-1",
    user_id: "user-1",
    name: "Food",
    kind: "expense",
    color: "#ef4444",
    icon: null,
    is_default: false,
    created_at: "2026-11-01T00:00:00Z",
    ...overrides,
  };
}

export function makeBudget(
  overrides: Partial<BudgetWithCategory> = {},
): BudgetWithCategory {
  return {
    id: "budget-1",
    user_id: "user-1",
    category_id: "category-1",
    month: "2026-11-01",
    limit_mode: "fixed",
    limit_amount: 700_000,
    limit_percent: null,
    enforcement: null,
    created_at: "2026-11-01T00:00:00Z",
    category: null,
    ...overrides,
  };
}

export function makeTransaction(
  overrides: Partial<TransactionWithCategory> = {},
): TransactionWithCategory {
  return {
    id: "transaction-1",
    user_id: "user-1",
    category_id: null,
    type: "expense",
    amount: 0,
    description: null,
    occurred_on: "2026-11-01",
    savings_flow: null,
    debt_flow: null,
    recurring_income_id: null,
    linked_transaction_id: null,
    created_at: "2026-11-01T00:00:00Z",
    category: null,
    ...overrides,
  };
}
