import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import {
  ensureMonthlyIncomePosted,
  listBudgetsForMonth,
  listCategories,
  listMonthTransactions,
  listMonthlyIncomes,
  listSavingsAccounts,
  listSavingsRuleSettlements,
  listSavingsRules,
  type SavingsRuleWithAccount,
} from "@/lib/data";
import { settleAutoSavings } from "@/lib/auto-savings";
import {
  budgetStatuses,
  incomeBaseFrom,
  receivedIncomeForMonth,
  savingsAllocationForMonth,
  savingsFundedByCategory,
  savingsGap,
  savingsTarget,
} from "@/lib/analytics";
import { isFeatureEnabled } from "@/lib/features";
import { bulanIni, bulanValid, hariIni, namaBulan } from "@/lib/format";
import { getDashboardI18n } from "@/lib/i18n/server";
import { MonthPicker } from "@/components/shared/month-picker";
import { PageHeader } from "@/components/shared/page-header";
import { BudgetAddButton } from "@/components/budgets/budget-add-button";
import { BudgetOverview } from "@/components/budgets/budget-overview";
import { BudgetList } from "@/components/budgets/budget-list";
import {
  SavingsAllocation,
  type SavingsRuleRow,
} from "@/components/budgets/savings-allocation";
import type {
  SavingsAccountBalance,
  SavingsRuleSettlement,
} from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDashboardI18n();
  return {
    title: t.budgetTitle,
    description: t.budgetDesc,
  };
}

interface AnggaranPageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function AnggaranPage({
  searchParams,
}: AnggaranPageProps) {
  const params = await searchParams;
  const month = bulanValid(params.month) ?? bulanIni();
  const currentMonth = bulanIni();
  const past = month < currentMonth;
  const { locale, t, profile } = await getDashboardI18n();

  const supabase = await createClient();
  const labOn = isFeatureEnabled(profile, "auto_savings");

  if (month === currentMonth) {
    await ensureMonthlyIncomePosted(supabase, month);
    if (labOn) await settleAutoSavings(supabase, month, profile);
  }

  const [
    budgets,
    monthTxs,
    categories,
    monthlyIncomes,
    savingsRules,
    savingsAccounts,
    settlements,
  ] = await Promise.all([
    listBudgetsForMonth(supabase, month),
    listMonthTransactions(supabase, month),
    listCategories(supabase, "expense"),
    listMonthlyIncomes(supabase, { activeOnly: true, kind: "income" }),
    labOn
      ? listSavingsRules(supabase)
      : Promise.resolve([] as SavingsRuleWithAccount[]),
    labOn
      ? listSavingsAccounts(supabase)
      : Promise.resolve([] as SavingsAccountBalance[]),
    labOn
      ? listSavingsRuleSettlements(supabase, month)
      : Promise.resolve([] as SavingsRuleSettlement[]),
  ]);

  const income = incomeBaseFrom(monthTxs, monthlyIncomes, month);
  // Closed months size percentage limits from what was actually recorded, so
  // editing a schedule today cannot rewrite past limits, remaining, or status.
  // The current month keeps the scheduled base. Future months follow the
  // current-month rule through `income.base`.
  const base = past ? income.actual : income.base;
  const globalMode = profile?.budget_mode ?? "flexible";
  const statuses = budgetStatuses(budgets, monthTxs, base, globalMode);
  const budgetTotal = statuses
    .filter((status) => status.limitAvailable)
    .reduce((sum, status) => sum + status.limit, 0);

  const fundedByCategory = savingsFundedByCategory(monthTxs);
  const receivedIncome = receivedIncomeForMonth(monthTxs, hariIni());
  // Received income can only fund the scheduled plan. Without a schedule the
  // recorded income is the only base, so the clamp falls back to it.
  const planBase = income.planned;
  const actionBase =
    planBase > 0 ? Math.min(receivedIncome, planBase) : receivedIncome;
  const settlementByRule = new Map(
    settlements.map((item) => [item.rule_id, item]),
  );
  const savingsRows: SavingsRuleRow[] = savingsRules.map((rule) => {
    const settlement = settlementByRule.get(rule.id);
    const planTarget = past
      ? Number(settlement?.target_amount ?? 0)
      : savingsTarget(rule.percent, base);
    const actionTarget = past
      ? planTarget
      : savingsTarget(rule.percent, actionBase);
    const funded = fundedByCategory[rule.account.category_id] ?? 0;
    const actionGap = past ? 0 : savingsGap(actionTarget, funded);

    return {
      rule,
      planTarget,
      funded,
      planGap: savingsGap(planTarget, funded),
      actionGap,
      canSettle:
        month === currentMonth &&
        rule.is_active &&
        !rule.account.is_archived &&
        actionGap >= 1,
      past,
    };
  });
  const savingsTotal = labOn
    ? savingsAllocationForMonth({
        month,
        currentMonth,
        incomeBase: base,
        rules: savingsRules.map((rule) => ({
          percent: rule.percent,
          is_active: rule.is_active,
          account_archived: rule.account.is_archived,
        })),
        settlements,
      })
    : 0;
  const eligibleAccounts = savingsAccounts.filter(
    (account) =>
      !account.is_archived &&
      !savingsRules.some((rule) => rule.account_id === account.id),
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.budgetTitle}
        tour="anggaran-header"
        actions={
          <>
            <MonthPicker />
            <BudgetAddButton
              month={month}
              categories={categories}
              existingBudgets={statuses.map((status) => status.budget)}
              incomeBase={base}
              savingsAmount={savingsTotal}
            />
          </>
        }
        description={
          <>
            {t.budgetPageDescBefore}{" "}
            <span className="font-semibold text-foreground">
              {namaBulan(month, locale)}
            </span>
            .
          </>
        }
      />

      <BudgetOverview
        statuses={statuses}
        incomeBase={base}
        incomeActual={income.actual}
        savingsAmount={savingsTotal}
        mode={globalMode}
        locale={locale}
      />

      <div data-tour="anggaran-list">
        <BudgetList
          statuses={statuses}
          categories={categories}
          month={month}
          incomeBase={base}
          savingsAmount={savingsTotal}
          globalMode={globalMode}
        />
      </div>

      {labOn ? (
        <SavingsAllocation
          rows={savingsRows}
          accounts={eligibleAccounts}
          rules={savingsRules}
          incomeBase={base}
          savingsTotal={savingsTotal}
          budgetTotal={budgetTotal}
          month={month}
          collapsible
        />
      ) : null}
    </div>
  );
}
