import { useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Landmark, Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { adminNav } from "@/components/layout/navConfig";
import { useAdminUsers } from "@/hooks/useAdminUsers";
import { useAdminTransactions } from "@/hooks/useAdminTransactions";
import { useAuditLogs } from "@/hooks/useAuditLogs";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { RoleBadge, StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageSpinner } from "@/components/ui/Spinner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { AccountCard } from "@/components/dashboard/AccountCard";
import { Switch } from "@/components/ui/Switch";
import { UserFormModal } from "@/components/admin/UserFormModal";
import { BalanceEditModal } from "@/components/admin/BalanceEditModal";
import { WithdrawalMessageModal } from "@/components/admin/WithdrawalMessageModal";
import { TransactionFormModal } from "@/components/admin/TransactionFormModal";
import { transactionMeta } from "@/components/dashboard/transactionMeta";
import { formatCurrency, formatDate, formatDateTime, formatSignedCurrency, getWithdrawalErrorMessage, initials, cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { logAudit } from "@/lib/audit";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";
import type { DemoTransaction } from "@/types/database";

export function AdminUserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { profile: adminProfile } = useAuth();
  const { users, loading: usersLoading, refresh: refreshUsers } = useAdminUsers();
  const { transactions, refresh: refreshTx } = useAdminTransactions();
  const { logs } = useAuditLogs();

  const [editOpen, setEditOpen] = useState(false);
  const [balanceOpen, setBalanceOpen] = useState(false);
  const [withdrawalOpen, setWithdrawalOpen] = useState(false);
  const [togglingTransfers, setTogglingTransfers] = useState(false);
  const [txModal, setTxModal] = useState<{ open: boolean; transaction: DemoTransaction | null }>({
    open: false,
    transaction: null,
  });
  const [deleteTarget, setDeleteTarget] = useState<DemoTransaction | null>(null);
  const [deleting, setDeleting] = useState(false);

  const user = users.find((u) => u.id === id);
  const account = user?.demo_accounts?.[0];

  const userTransactions = useMemo(
    () => transactions.filter((t) => t.account_id === account?.id),
    [transactions, account?.id],
  );

  const balanceHistory = useMemo(
    () => logs.filter((l) => l.action === "balance_update" && l.target_id === account?.id),
    [logs, account?.id],
  );

  function refreshAll() {
    refreshUsers();
    refreshTx();
  }

  async function handleToggleTransfers() {
    if (!account) return;
    const next = !account.block_transfers;
    setTogglingTransfers(true);
    const { error } = await supabase
      .from("demo_accounts")
      .update({ block_transfers: next })
      .eq("id", account.id);
    setTogglingTransfers(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    await logAudit(adminProfile, {
      action: "transfer_block_update",
      target_table: "demo_accounts",
      target_id: account.id,
      target_label: account.account_name,
      previous_value: { block_transfers: Boolean(account.block_transfers) },
      new_value: { block_transfers: next },
    });

    toast.success(next ? "Transfers blocked for this account." : "Transfers enabled for this account.");
    refreshUsers();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error } = await supabase.from("demo_transactions").delete().eq("id", deleteTarget.id);
    if (!error) {
      await logAudit(adminProfile, {
        action: "transaction_delete",
        target_table: "demo_transactions",
        target_id: deleteTarget.id,
        target_label: deleteTarget.description,
        previous_value: deleteTarget,
        new_value: null,
      });
      toast.success("Transaction deleted.");
      refreshAll();
    } else {
      toast.error(error.message);
    }
    setDeleting(false);
    setDeleteTarget(null);
  }

  if (usersLoading) {
    return (
      <AppShell navItems={adminNav} title="User details">
        <PageSpinner />
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell navItems={adminNav} title="User details">
        <Card>
          <CardBody>
            <EmptyState title="User not found" description="This user may have been removed." />
          </CardBody>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell navItems={adminNav} title={user.full_name}>
      <div className="space-y-6">
        <Link to="/admin/users" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700">
          <ArrowLeft className="size-4" /> Back to users
        </Link>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardBody className="flex flex-col items-center py-8 text-center">
              <span
                className="mb-4 flex size-16 items-center justify-center rounded-full text-xl font-bold text-white"
                style={{ backgroundColor: user.avatar_color }}
              >
                {initials(user.full_name)}
              </span>
              <p className="font-display text-lg font-semibold text-slate-900">{user.full_name}</p>
              <p className="text-sm text-slate-500">{user.email}</p>
              <div className="mt-3">
                <RoleBadge role={user.role} />
              </div>
              <p className="mt-4 text-xs text-slate-400">Joined {formatDate(user.created_at)}</p>
              <Button variant="outline" size="sm" className="mt-5 w-full" onClick={() => setEditOpen(true)}>
                <Pencil className="size-4" /> Edit profile
              </Button>
            </CardBody>
          </Card>

          <div className="space-y-6 lg:col-span-2">
            {account ? (
              <>
                <AccountCard account={account} />
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-800">Block transfers</p>
                      <p className="text-xs text-slate-500">
                        Prevent this customer from sending money or creating transfers.
                      </p>
                    </div>
                    <Switch
                      checked={Boolean(account.block_transfers)}
                      disabled={togglingTransfers}
                      onChange={handleToggleTransfers}
                      label="Block transfers"
                    />
                  </div>
                  <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2 text-xs text-slate-600">
                      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-800">Withdrawal pop-up: </span>
                        <span>{getWithdrawalErrorMessage(account) ?? "Disabled (withdrawals allowed)"}</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:shrink-0">
                      <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => setWithdrawalOpen(true)}>
                        <ShieldAlert className="size-4" /> Edit restrictions
                      </Button>
                      <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => setBalanceOpen(true)}>
                        <Landmark className="size-4" /> Adjust balance
                      </Button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <Card>
                <CardBody>
                  <EmptyState title="No account" description="This user doesn't have an account provisioned yet." />
                </CardBody>
              </Card>
            )}
          </div>
        </div>

        {account && balanceHistory.length > 0 && (
          <Card>
            <CardHeader title="Balance audit trail" subtitle="Previous and new balance for each admin adjustment." />
            <CardBody className="space-y-3">
              {balanceHistory.map((log) => {
                const prev = log.previous_value as { balance?: number } | null;
                const next = log.new_value as { balance?: number } | null;
                return (
                  <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm">
                    <div className="flex items-center gap-2 text-slate-600">
                      <span className="font-medium text-slate-800">{formatCurrency(prev?.balance ?? 0)}</span>
                      <span>→</span>
                      <span className="font-semibold text-navy-900">{formatCurrency(next?.balance ?? 0)}</span>
                    </div>
                    <div className="text-xs text-slate-400">
                      {log.admin_name ?? "Admin"} · {formatDateTime(log.created_at)}
                    </div>
                  </div>
                );
              })}
            </CardBody>
          </Card>
        )}

        {account && (
          <Card>
            <CardHeader
              title="Transaction history"
              subtitle={`${userTransactions.length} transactions`}
              action={
                <Button size="sm" onClick={() => setTxModal({ open: true, transaction: null })}>
                  <Plus className="size-4" /> Add transaction
                </Button>
              }
            />
            <CardBody>
              {userTransactions.length === 0 ? (
                <EmptyState title="No transactions" description="Add the first transaction for this user." />
              ) : (
                <>
                  <div className="divide-y divide-slate-100 md:hidden">
                    {userTransactions.map((tx) => (
                      <div key={tx.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-800">{tx.description}</p>
                            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-400">
                              <span>{transactionMeta[tx.type].label}</span>
                              <span aria-hidden>·</span>
                              <span>{formatDate(tx.transaction_date)}</span>
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            <span className={cn("text-sm font-semibold tabular-nums", tx.amount >= 0 ? "text-accent-700" : "text-slate-800")}>
                              {formatSignedCurrency(tx.amount)}
                            </span>
                            <StatusBadge status={tx.status} />
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setTxModal({ open: true, transaction: tx })}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-brand-600"
                          >
                            <Pencil className="size-3.5" /> Edit
                          </button>
                          <button
                            onClick={() => setDeleteTarget(tx)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="size-3.5" /> Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                          <th className="py-2.5 pr-4">Description</th>
                          <th className="py-2.5 pr-4">Type</th>
                          <th className="py-2.5 pr-4">Date</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 pr-4 text-right">Amount</th>
                          <th className="py-2.5 pl-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {userTransactions.map((tx) => (
                          <tr key={tx.id} className="hover:bg-slate-50/70">
                            <td className="max-w-[220px] truncate py-3 pr-4 font-medium text-slate-700">{tx.description}</td>
                            <td className="py-3 pr-4 text-slate-500">{transactionMeta[tx.type].label}</td>
                            <td className="py-3 pr-4 text-slate-500">{formatDate(tx.transaction_date)}</td>
                            <td className="py-3 pr-4">
                              <StatusBadge status={tx.status} />
                            </td>
                            <td className={cn("py-3 pr-4 text-right font-semibold tabular-nums", tx.amount >= 0 ? "text-accent-700" : "text-slate-800")}>
                              {formatSignedCurrency(tx.amount)}
                            </td>
                            <td className="py-3 pl-4">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => setTxModal({ open: true, transaction: tx })}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
                                  title="Edit"
                                >
                                  <Pencil className="size-4" />
                                </button>
                                <button
                                  onClick={() => setDeleteTarget(tx)}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                  title="Delete"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </CardBody>
          </Card>
        )}
      </div>

      <UserFormModal open={editOpen} onClose={() => setEditOpen(false)} onSuccess={refreshAll} user={user} />
      {account && (
        <>
          <BalanceEditModal open={balanceOpen} onClose={() => setBalanceOpen(false)} account={account} onSuccess={refreshAll} />
          <WithdrawalMessageModal open={withdrawalOpen} onClose={() => setWithdrawalOpen(false)} account={account} onSuccess={refreshAll} />
          <TransactionFormModal
            open={txModal.open}
            onClose={() => setTxModal({ open: false, transaction: null })}
            onSuccess={refreshAll}
            accounts={[{ accountId: account.id, label: `${user.full_name} — ${account.iban}` }]}
            transaction={txModal.transaction}
            defaultAccountId={account.id}
          />
        </>
      )}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this transaction?"
        description="This permanently removes the transaction. This cannot be undone."
        confirmLabel="Delete transaction"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
