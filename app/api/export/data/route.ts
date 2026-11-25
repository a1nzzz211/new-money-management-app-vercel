import { createClient } from "@/lib/supabase/server";
import {
  getProfile,
  listAllBudgets,
  listAllTransactions,
  listCategories,
  listDebtPayments,
  listDebts,
  listGoalContributions,
  listGoalsWithProgress,
  listAllSavingsRuleSettlements,
  listMonthlyIncomes,
  listSavingsAccounts,
  listSavingsRules,
} from "@/lib/data";
import { APP_TIME_ZONE, hariIni } from "@/lib/format";
import { getServerI18n } from "@/lib/i18n/server";
import { consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const TRANSACTION_LIMIT = 10_000;
const MAX_RESPONSE_BYTES = 4_000_000;

/**
 * Full JSON export of the signed-in user's data. Every query uses the
 * per-request Supabase client (RLS-scoped); chunked reads also filter by
 * `user_id`. The shared export rate limit applies.
 */
export async function GET() {
  const { t } = await getServerI18n();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ error: t.sessionMissing }, { status: 401 });
  }

  const rate = await consumeRateLimit(supabase, "export", 20, 60 * 60);
  if (!rate.ok) {
    return Response.json(
      { error: t.exportRateLimited },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfter) },
      },
    );
  }

  try {
    const [
      profile,
      categories,
      transactions,
      budgets,
      savingsAccounts,
      savingsRules,
      savingsSettlements,
      goals,
      contributions,
      monthlyIncomes,
      debts,
      debtPayments,
    ] = await Promise.all([
      getProfile(supabase, user.id),
      listCategories(supabase),
      listAllTransactions(
        supabase,
        { userId: user.id },
        TRANSACTION_LIMIT,
      ),
      listAllBudgets(supabase, user.id),
      listSavingsAccounts(supabase, { includeArchived: true }),
      listSavingsRules(supabase),
      listAllSavingsRuleSettlements(supabase, user.id),
      listGoalsWithProgress(supabase),
      listGoalContributions(supabase, user.id),
      listMonthlyIncomes(supabase),
      listDebts(supabase, { userId: user.id }),
      listDebtPayments(supabase),
    ]);

    const payload = {
      app: "Ainzz's Planner",
      version: 1,
      exported_at: new Date().toISOString(),
      timezone: APP_TIME_ZONE,
      profile,
      categories,
      transactions: transactions.rows,
      transactions_truncated: transactions.truncated,
      budgets,
      savings_accounts: savingsAccounts,
      savings_rules: savingsRules,
      savings_rule_settlements: savingsSettlements,
      savings_goals: goals,
      goal_contributions: contributions,
      monthly_incomes: monthlyIncomes,
      debts,
      debt_payments: debtPayments,
    };

    const body = JSON.stringify(payload, null, 2);
    if (Buffer.byteLength(body, "utf8") > MAX_RESPONSE_BYTES) {
      return Response.json(
        { error: t.dataExportTooLarge },
        { status: 413 },
      );
    }

    const filename = `ainzz-planner-data-${hariIni()}.json`;
    return new Response(body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json({ error: t.dataExportFailed }, { status: 500 });
  }
}
