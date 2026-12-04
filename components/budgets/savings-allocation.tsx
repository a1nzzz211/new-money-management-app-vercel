"use client";

import * as React from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SavingsRuleDialog } from "@/components/budgets/savings-rule-dialog";
import { Money } from "@/components/shared/money";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import {
  deleteSavingsRule,
  setSavingsRuleActive,
  settleSavingsRuleAction,
} from "@/lib/actions/savings-rules";
import { savingsAccountTypeLabel } from "@/lib/savings-labels";
import { cn } from "@/lib/utils";
import type { SavingsRuleWithAccount } from "@/lib/data";
import type { SavingsAccount } from "@/lib/types";
import {
  ChevronDownIcon,
  LandmarkIcon,
  Loader2Icon,
  PauseIcon,
  PencilIcon,
  PlayIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";

export interface SavingsRuleRow {
  rule: SavingsRuleWithAccount;
  planTarget: number;
  funded: number;
  planGap: number;
  actionGap: number;
  canSettle: boolean;
  past: boolean;
}

interface SavingsAllocationProps {
  rows: SavingsRuleRow[];
  accounts: Array<Pick<SavingsAccount, "id" | "name" | "account_type" | "color">>;
  rules: SavingsRuleWithAccount[];
  incomeBase: number;
  savingsTotal: number;
  budgetTotal: number;
  month: string;
  collapsible?: boolean;
}

export function SavingsAllocation({
  rows,
  accounts,
  rules,
  incomeBase,
  savingsTotal,
  budgetTotal,
  month,
  collapsible = false,
}: SavingsAllocationProps) {
  const { locale, t } = useI18n();
  const { format } = useCurrency();
  const contentId = React.useId();
  const [open, setOpen] = React.useState(
    () => !collapsible || rows.length === 0,
  );
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingRule, setEditingRule] =
    React.useState<SavingsRuleWithAccount | null>(null);
  const [deletingRule, setDeletingRule] =
    React.useState<SavingsRuleWithAccount | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const openAdd = () => {
    setEditingRule(null);
    setDialogOpen(true);
  };

  const openEdit = (rule: SavingsRuleWithAccount) => {
    setEditingRule(rule);
    setDialogOpen(true);
  };

  const toggleRule = (rule: SavingsRuleWithAccount) => {
    startTransition(async () => {
      const res = await setSavingsRuleActive(
        rule.id,
        !rule.is_active,
        month,
      );
      if (!res.ok) {
        toastError(res.error);
        return;
      }
      toast.success(
        rule.is_active ? t.savingsRulePausedToast : t.savingsRuleResumedToast,
      );
    });
  };

  const settle = (rule: SavingsRuleWithAccount) => {
    startTransition(async () => {
      const res = await settleSavingsRuleAction(rule.id);
      if (!res.ok) {
        toastError(res.error);
        return;
      }
      toast.success(
        res.amount > 0
          ? `${t.savingsRuleSettleSuccess}: ${format(res.amount)}`
          : t.savingsRuleSettleNothing,
      );
    });
  };

  const removeRule = () => {
    if (!deletingRule) return;
    startTransition(async () => {
      const res = await deleteSavingsRule(deletingRule.id);
      if (!res.ok) {
        toastError(res.error);
        return;
      }
      toast.success(t.savingsRuleDeleted);
      setDeletingRule(null);
    });
  };

  const savingsPct =
    incomeBase > 0 ? Math.round((savingsTotal / incomeBase) * 100) : null;

  return (
    <>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 lg:px-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              {t.savingsAllocationTitle}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t.savingsAllocationDesc}
            </p>
          </div>
          {accounts.length > 0 || collapsible ? (
            <div className="flex items-center gap-1.5">
              {accounts.length > 0 ? (
                <Button onClick={openAdd} size="sm" className="gap-1.5">
                  <PlusIcon className="size-4" />
                  {t.savingsRuleAdd}
                </Button>
              ) : null}
              {collapsible ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-expanded={open}
                  aria-controls={contentId}
                  onClick={() => setOpen((value) => !value)}
                  title={t.budgetDetails}
                >
                  <ChevronDownIcon
                    className={cn(
                      "size-4 transition-transform",
                      open && "rotate-180",
                    )}
                  />
                  <span className="sr-only">{t.budgetDetails}</span>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div id={contentId} hidden={collapsible && !open}>
          {rows.length === 0 ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 px-6 py-8 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <LandmarkIcon className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                {t.savingsRuleEmpty}
              </p>
              <p className="max-w-sm text-xs text-muted-foreground">
                {t.savingsRuleEmptyDesc}
              </p>
            </div>
            {accounts.length === 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  {t.savingsRuleNoAccounts}
                </p>
                <Link
                  href="/tabungan"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "gap-1.5",
                  )}
                >
                  <LandmarkIcon className="size-4" />
                  {t.savingsTitle}
                </Link>
              </div>
            ) : null}
          </div>
        ) : (
          <div>
            {rows.map((row) => {
              const { rule } = row;
              const unavailable = !rule.is_active || rule.account.is_archived;
              const title = unavailable
                ? rule.account.is_archived
                  ? t.savingsRuleArchivedAccount
                  : t.savingsRulePausedBadge
                : row.canSettle
                  ? t.savingsRuleSettle
                  : null;

              return (
                <div
                  key={rule.id}
                  className={cn(
                    "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 border-b border-border px-4 py-3.5 last:border-b-0 hover:bg-muted/30 lg:grid-cols-[minmax(0,1fr)_minmax(190px,auto)_auto] lg:items-center lg:px-5",
                    unavailable && "opacity-75",
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        aria-hidden
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: rule.account.color }}
                      />
                      <p className="min-w-0 truncate text-sm font-medium text-foreground">
                        {rule.account.name}
                      </p>
                      <Badge
                        variant="secondary"
                        className="border-transparent bg-muted text-[10px] font-medium text-muted-foreground"
                      >
                        {savingsAccountTypeLabel(
                          rule.account.account_type,
                          locale,
                        )}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className={cn(
                          "text-[10px]",
                          rule.is_active
                            ? "border-transparent bg-positive/10 text-positive"
                            : "border-transparent bg-warning/10 text-warning",
                        )}
                      >
                        {rule.is_active
                          ? rule.auto_deposit
                            ? t.savingsRuleAutoBadge
                            : t.savingsRuleManualBadge
                          : t.savingsRulePausedBadge}
                      </Badge>
                      {rule.account.is_archived ? (
                        <Badge variant="secondary" className="text-[10px]">
                          {t.savingsRuleArchivedAccount}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 pl-5 text-[11px] text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {rule.percent}%
                      </span>
                    </p>
                  </div>

                  {unavailable ? (
                    <p className="col-span-2 text-[11px] text-muted-foreground lg:col-span-1 lg:justify-self-end">
                      {title}
                    </p>
                  ) : (
                    <div className="col-span-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[11px] text-muted-foreground lg:col-span-1 lg:justify-end lg:text-right">
                      <span>
                        {t.savingsRuleTarget}{" "}
                        <span className="font-semibold tabular-nums text-foreground">
                          <Money value={row.planTarget} />
                        </span>
                      </span>
                      <span>
                        {t.savingsRuleFunded}{" "}
                        <span className="tabular-nums text-foreground">
                          <Money value={row.funded} />
                        </span>
                      </span>
                      {row.planGap > 0 ? (
                        <span>
                          {t.savingsRuleGap}{" "}
                          <span className="tabular-nums text-foreground">
                            <Money value={row.planGap} />
                          </span>
                        </span>
                      ) : null}
                      {!row.past && row.actionGap < row.planGap ? (
                        <span className="basis-full text-warning lg:text-right">
                          {row.actionGap > 0
                            ? `${t.savingsRuleActionGap} ${format(row.actionGap)} · `
                            : ""}
                          {t.savingsRuleWaitingIncome}
                        </span>
                      ) : null}
                    </div>
                  )}

                  <div className="col-start-2 row-start-1 flex items-center justify-self-end gap-0.5 lg:col-start-3">
                    {row.canSettle ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mr-1"
                        disabled={isPending}
                        onClick={() => settle(rule)}
                      >
                        {isPending ? (
                          <Loader2Icon className="mr-1.5 size-3.5 animate-spin" />
                        ) : null}
                        {t.savingsRuleSettle}
                      </Button>
                    ) : null}
                    {rule.account.is_archived ? null : (
                      <>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => openEdit(rule)}
                          title={t.savingsRuleEdit}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <PencilIcon className="size-3.5" />
                          <span className="sr-only">
                            {t.savingsRuleEdit}
                          </span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => toggleRule(rule)}
                          disabled={isPending}
                          title={
                            rule.is_active
                              ? t.savingsRulePause
                              : t.savingsRuleResume
                          }
                          className="text-muted-foreground hover:text-foreground"
                        >
                          {rule.is_active ? (
                            <PauseIcon className="size-3.5" />
                          ) : (
                            <PlayIcon className="size-3.5" />
                          )}
                          <span className="sr-only">
                            {rule.is_active
                              ? t.savingsRulePause
                              : t.savingsRuleResume}
                          </span>
                        </Button>
                      </>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => setDeletingRule(rule)}
                      title={t.savingsRuleDelete}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2Icon className="size-3.5" />
                      <span className="sr-only">
                        {t.savingsRuleDelete}
                      </span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {rows.length > 0 ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 lg:px-5">
              <p className="text-xs text-muted-foreground">
                {t.savingsAllocationTotal}{" "}
                <span className="font-semibold text-foreground">
                  <Money value={savingsTotal} />
                </span>
              </p>
              {savingsPct !== null ? (
                <p className="text-[11px] text-muted-foreground">
                  {savingsPct}% {t.savingsAllocationOf}
                </p>
              ) : null}
            </div>
            {incomeBase > 0 && budgetTotal + savingsTotal > incomeBase + 0.01 ? (
              <p className="border-t border-border px-4 py-2 text-[11px] font-medium text-negative lg:px-5">
                {t.savingsAllocationOver}
              </p>
            ) : null}
          </>
        ) : null}
        </div>

        {collapsible && !open ? (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-muted-foreground lg:px-5">
            <span>
              {t.savingsAllocationTotal}{" "}
              <span className="font-semibold text-foreground">
                <Money value={savingsTotal} />
              </span>
            </span>
            {savingsPct !== null ? (
              <span>
                {savingsPct}% {t.savingsAllocationOf}
              </span>
            ) : null}
          </div>
        ) : null}
      </Card>

      <SavingsRuleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        accounts={accounts}
        rules={rules}
        incomeBase={incomeBase}
        budgetTotal={budgetTotal}
        month={month}
        initialData={editingRule}
      />

      <AlertDialog
        open={Boolean(deletingRule)}
        onOpenChange={(open) => {
          if (!open && !isPending) setDeletingRule(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Trash2Icon className="size-5" />
            </div>
            <AlertDialogTitle>{t.savingsRuleDeleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.savingsRuleDeleteDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {deletingRule ? (
            <div className="rounded-lg border bg-muted/30 p-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-foreground">
                  {deletingRule.account.name}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {deletingRule.percent}%
                </span>
              </div>
            </div>
          ) : null}

          <AlertDialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setDeletingRule(null)}
            >
              {t.cancel}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={removeRule}
            >
              {isPending ? (
                <Loader2Icon className="mr-1.5 size-4 animate-spin" />
              ) : null}
              {t.savingsRuleDelete}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
