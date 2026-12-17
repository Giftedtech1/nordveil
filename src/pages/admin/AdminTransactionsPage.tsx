import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Search, Plus, Pencil, Trash2, Receipt } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { adminNav } from "@/components/layout/navConfig";
import { useAdminUsers } from "@/hooks/useAdminUsers";
import { useAdminTransactions, type AdminTransactionRow } from "@/hooks/useAdminTransactions";
import { Card, CardBody } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LineSkeleton } from "@/components/ui/Spinner";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { TransactionFormModal } from "@/components/admin/TransactionFormModal";
import { transactionMeta } from "@/components/dashboard/transactionMeta";
import { formatDate, formatSignedCurrency, cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { logAudit } from "@/lib/audit";
import { useAuth } from "@/contexts/AuthContext";
import type { TransactionStatus, TransactionType } from "@/types/database";

export function AdminTransactionsPage() {
  const { profile } = useAuth();
  const { users } = useAdminUsers();
  const { transactions, loading, refresh } = useAdminTransactions();

  const [query, setQuery] = useState("");
  const [type, setType] = useState<TransactionType | "all">("all");
  const [status, setStatus] = useState<TransactionStatus | "all">("all");

  const [formState, setFormState] = useState<{ open: boolean; transaction: AdminTransactionRow | null }>({
    open: false,
    transaction: null,
  });
  const [deleteTarget, setDeleteTarget] = useState<AdminTransactionRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const accounts = useMemo(
    () =>
      users
        .filter((u) => u.demo_accounts?.length)
        .map((u) => ({ accountId: u.demo_accounts[0].id, label: `${u.full_name} — ${u.demo_accounts[0].iban}` })),
    [users],
  );

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (type !== "all" && tx.type !== type) return false;
      if (status !== "all" && tx.status !== status) return false;
      if (query) {
        const q = query.toLowerCase();
        const owner = tx.demo_accounts?.profiles?.full_name?.toLowerCase() ?? "";
        const iban = tx.demo_accounts?.iban?.toLowerCase() ?? "";
        if (!tx.description.toLowerCase().includes(q) && !owner.includes(q) && !iban.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, type, status, query]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error } = await supabase.from("demo_transactions").delete().eq("id", deleteTarget.id);
    if (!error) {
      await logAudit(profile, {
        action: "transaction_delete",
        target_table: "demo_transactions",
        target_id: deleteTarget.id,
        target_label: deleteTarget.description,
        previous_value: deleteTarget,
        new_value: null,
      });
      toast.success("Transaction deleted.");
      refresh();
    } else {
      toast.error(error.message);
    }
    setDeleting(false);
    setDeleteTarget(null);
  }

  return (
    <AppShell navItems={adminNav} title="All transactions">
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">Every transaction across all users.</p>
          <Button className="w-full sm:w-auto" onClick={() => setFormState({ open: true, transaction: null })} disabled={accounts.length === 0}>
            <Plus className="size-4" /> Add transaction
          </Button>
        </div>

        <Card>
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input label="Search" placeholder="Description, user, or IBAN..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="w-full sm:w-44">
              <Select label="Type" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
                <option value="all">All types</option>
                <option value="deposit">Deposit</option>
                <option value="withdrawal">Withdrawal</option>
                <option value="transfer">Transfer</option>
                <option value="payment">Payment</option>
                <option value="refund">Refund</option>
              </Select>
            </div>
            <div className="w-full sm:w-44">
              <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
                <option value="all">All statuses</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </Select>
            </div>
          </CardBody>
        </Card>

        <Card>
          {loading && (
            <CardBody className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <LineSkeleton key={i} className="h-12" />
              ))}
            </CardBody>
          )}

          {!loading && filtered.length === 0 && (
            <CardBody>
              <EmptyState icon={query ? Search : Receipt} title="No transactions found" description="Try adjusting filters, or add a new transaction." />
            </CardBody>
          )}

          {!loading && filtered.length > 0 && (
            <>
              <div className="divide-y divide-slate-100 md:hidden">
                {filtered.map((tx) => (
                  <div key={tx.id} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{tx.description}</p>
                        <p className="truncate text-xs text-slate-500">{tx.demo_accounts?.profiles?.full_name ?? "—"}</p>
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
                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                      <span className="truncate font-mono text-[11px] text-slate-400">{tx.demo_accounts?.iban}</span>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          onClick={() => setFormState({ open: true, transaction: tx })}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-brand-600"
                        >
                          <Pencil className="size-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget(tx)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="size-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                      <th className="px-5 py-3">User</th>
                      <th className="px-5 py-3">Description</th>
                      <th className="px-5 py-3">Type</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Amount</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-slate-700">{tx.demo_accounts?.profiles?.full_name ?? "—"}</p>
                          <p className="font-mono text-xs text-slate-400">{tx.demo_accounts?.iban}</p>
                        </td>
                        <td className="max-w-[220px] truncate px-5 py-3.5 text-slate-600">{tx.description}</td>
                        <td className="px-5 py-3.5 text-slate-500">{transactionMeta[tx.type].label}</td>
                        <td className="px-5 py-3.5 text-slate-500">{formatDate(tx.transaction_date)}</td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={tx.status} />
                        </td>
                        <td className={cn("px-5 py-3.5 text-right font-semibold tabular-nums", tx.amount >= 0 ? "text-accent-700" : "text-slate-800")}>
                          {formatSignedCurrency(tx.amount)}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => setFormState({ open: true, transaction: tx })}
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
        </Card>
      </div>

      <TransactionFormModal
        open={formState.open}
        onClose={() => setFormState({ open: false, transaction: null })}
        onSuccess={refresh}
        accounts={accounts}
        transaction={formState.transaction}
      />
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
