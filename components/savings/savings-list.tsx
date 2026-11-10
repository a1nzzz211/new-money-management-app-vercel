"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SavingsCard } from "@/components/savings/savings-card";
import { SavingsDialog } from "@/components/savings/savings-dialog";
import { SavingsEntryDialog } from "@/components/savings/savings-entry-dialog";
import { Money } from "@/components/shared/money";
import { useI18n } from "@/components/providers/i18n-provider";
import {
  deleteSavingsAccount,
  setSavingsAccountArchived,
} from "@/lib/actions/savings";
import type { SavingsAccountBalance, SavingsFlow } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import {
  ArchiveIcon,
  LandmarkIcon,
  Loader2Icon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";

interface SavingsListProps {
  accounts: SavingsAccountBalance[];
  archivedView: boolean;
  netAvailable: number;
}

type PendingAction =
  | { account: SavingsAccountBalance; mode: "archive" | "unarchive" | "delete" }
  | null;

export function SavingsList({
  accounts,
  archivedView,
  netAvailable,
}: SavingsListProps) {
  const { t } = useI18n();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingAccount, setEditingAccount] =
    React.useState<SavingsAccountBalance | null>(null);
  const [entry, setEntry] = React.useState<{
    account: SavingsAccountBalance;
    flow: SavingsFlow;
  } | null>(null);
  const [pendingAction, setPendingAction] = React.useState<PendingAction>(null);
  const [isPending, startTransition] = React.useTransition();

  const openAdd = () => {
    setEditingAccount(null);
    setDialogOpen(true);
  };

  const openEdit = (account: SavingsAccountBalance) => {
    setEditingAccount(account);
    setDialogOpen(true);
  };

  const runAction = () => {
    if (!pendingAction) return;
    const { account, mode } = pendingAction;

    startTransition(async () => {
      const res =
        mode === "delete"
          ? await deleteSavingsAccount(account.id)
          : await setSavingsAccountArchived(account.id, mode === "archive");

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      toast.success(
        mode === "delete"
          ? t.accountDeleted
          : mode === "archive"
            ? t.accountArchived
            : t.accountReactivated,
      );
      setPendingAction(null);
    });
  };

  const emptyTitle = archivedView
    ? t.emptyArchivedAccountsTitle
    : t.emptyAccountsTitle;
  const emptyDescription = archivedView
    ? t.emptyArchivedAccountsDesc
    : t.emptyAccountsDesc;

  return (
    <>
      <div className="flex flex-col gap-4">
        {accounts.length === 0 ? (
          <div className="flex min-h-[300px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card/50 p-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <LandmarkIcon className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">{emptyTitle}</p>
              <p className="max-w-sm text-xs text-muted-foreground">
                {emptyDescription}
              </p>
            </div>
            {!archivedView && (
              <Button onClick={openAdd} size="sm" className="mt-2 gap-1.5" data-tour="tabungan-add">
                <PlusIcon className="size-4" />
                {t.addAccount}
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {accounts.length}
                </span>{" "}
                {archivedView
                  ? accounts.length === 1
                    ? t.accountsArchivedCountOne
                    : t.accountsArchivedCount
                  : accounts.length === 1
                    ? t.accountsActiveCountOne
                    : t.accountsActiveCount}
              </p>
              {!archivedView && (
                <Button
                  onClick={openAdd}
                  size="sm"
                  className="gap-1.5 self-start sm:self-auto"
                  data-tour="tabungan-add"
                >
                  <PlusIcon className="size-4" />
                  {t.addAccount}
                </Button>
              )}
            </div>

            <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {accounts.map((account) => (
                <SavingsCard
                  key={account.id}
                  account={account}
                  onDeposit={() => setEntry({ account, flow: "deposit" })}
                  onWithdraw={() => setEntry({ account, flow: "withdrawal" })}
                  onEdit={() => openEdit(account)}
                  onToggleArchive={() =>
                    setPendingAction({
                      account,
                      mode: account.is_archived ? "unarchive" : "archive",
                    })
                  }
                  onDelete={() =>
                    setPendingAction({ account, mode: "delete" })
                  }
                />
              ))}
            </div>
          </>
        )}
      </div>

      <SavingsDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialData={editingAccount}
      />

      <SavingsEntryDialog
        open={Boolean(entry)}
        onOpenChange={(open) => {
          if (!open) setEntry(null);
        }}
        account={entry?.account ?? null}
        flow={entry?.flow ?? "deposit"}
        netAvailable={netAvailable}
      />

      <AlertDialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open && !isPending) setPendingAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <div
              className={`mb-1 flex size-10 items-center justify-center rounded-full ${
                pendingAction?.mode === "delete"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-warning/10 text-warning "
              }`}
            >
              {pendingAction?.mode === "delete" ? (
                <Trash2Icon className="size-5" />
              ) : (
                <ArchiveIcon className="size-5" />
              )}
            </div>
            <AlertDialogTitle>
              {pendingAction?.mode === "delete"
                ? t.deleteAccountTitle
                : pendingAction?.mode === "archive"
                  ? t.archiveAccountTitle
                  : t.reactivateAccountTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.mode === "delete"
                ? t.deleteSavingsAccountDesc
                : pendingAction?.mode === "archive"
                  ? t.archiveAccountDesc
                  : t.reactivateAccountDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {pendingAction && (
            <div className="rounded-lg border bg-muted/30 p-3 text-xs">
              <div className="flex justify-between gap-3">
                <span className="font-medium text-foreground">
                  {pendingAction.account.name}
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  <Money value={Number(pendingAction.account.balance)} />
                </span>
              </div>
            </div>
          )}

          <AlertDialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setPendingAction(null)}
            >
              {t.cancel}
            </Button>
            <Button
              type="button"
              variant={
                pendingAction?.mode === "delete" ? "destructive" : "default"
              }
              disabled={isPending}
              onClick={runAction}
            >
              {isPending && (
                <Loader2Icon className="mr-1.5 size-4 animate-spin" />
              )}
              {pendingAction?.mode === "delete"
                ? t.deleteSavingsAccount
                : pendingAction?.mode === "archive"
                  ? t.archiveAccount
                  : t.activateAccount}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
