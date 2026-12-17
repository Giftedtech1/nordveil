import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Users, Landmark, Receipt, Clock, ArrowRight, ClipboardList } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { adminNav } from "@/components/layout/navConfig";
import { useAdminUsers } from "@/hooks/useAdminUsers";
import { useAdminTransactions } from "@/hooks/useAdminTransactions";
import { useAuditLogs } from "@/hooks/useAuditLogs";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { CardSkeleton } from "@/components/ui/Spinner";
import { formatCurrency, formatDateTime, formatSignedCurrency, initials } from "@/lib/utils";
import { transactionMeta } from "@/components/dashboard/transactionMeta";

const ACTION_LABELS: Record<string, string> = {
  balance_update: "adjusted a balance",
  withdrawal_message_update: "updated account restrictions",
  transfer_block_update: "toggled transfer block",
  transaction_create: "created a transaction",
  transaction_update: "updated a transaction",
  transaction_delete: "deleted a transaction",
  user_create: "created a user",
  user_update: "updated a user",
};

export function AdminDashboardPage() {
  const { users, loading: usersLoading } = useAdminUsers();
  const { transactions, loading: txLoading } = useAdminTransactions();
  const { logs, loading: logsLoading } = useAuditLogs();

  const stats = useMemo(() => {
    const customers = users.filter((u) => u.role === "customer");
    const totalBalance = customers.reduce((sum, u) => sum + (u.demo_accounts?.[0]?.balance ?? 0), 0);
    const pending = transactions.filter((t) => t.status === "pending").length;
    return { totalUsers: users.length, customers: customers.length, totalBalance, pending };
  }, [users, transactions]);

  const loading = usersLoading || txLoading;

  return (
    <AppShell navItems={adminNav} title="Admin overview">
      <div className="space-y-6">
        <p className="text-sm text-slate-500">A snapshot of your bank.</p>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard icon={Users} label="Total users" value={String(stats.totalUsers)} tone="blue" hint={`${stats.customers} customers`} />
            <StatCard icon={Landmark} label="Total balance" value={formatCurrency(stats.totalBalance)} tone="green" />
            <StatCard icon={Receipt} label="Total transactions" value={String(transactions.length)} tone="slate" />
            <StatCard icon={Clock} label="Pending transactions" value={String(stats.pending)} tone="red" />
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <CardHeader
              title="Recent transactions"
              subtitle="Across all users"
              action={
                <Link to="/admin/transactions" className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline">
                  View all <ArrowRight className="size-3.5" />
                </Link>
              }
            />
            <CardBody className="pt-2">
              {!loading && transactions.length === 0 && (
                <EmptyState icon={Receipt} title="No transactions yet" description="Transactions will appear here." />
              )}
              {transactions.slice(0, 6).map((tx) => (
                <div key={tx.id} className="flex items-center gap-3 border-b border-slate-50 py-3 last:border-0">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                    {(() => {
                      const Icon = transactionMeta[tx.type].icon;
                      return <Icon className="size-4" />;
                    })()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-700">{tx.description}</p>
                    <p className="truncate text-xs text-slate-400">
                      {tx.demo_accounts?.profiles?.full_name ?? "Unknown user"} · {formatDateTime(tx.transaction_date)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-sm font-semibold tabular-nums text-slate-800">{formatSignedCurrency(tx.amount)}</span>
                    <StatusBadge status={tx.status} />
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader
              title="Recent admin activity"
              action={
                <Link to="/admin/audit-log" className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline">
                  View log <ArrowRight className="size-3.5" />
                </Link>
              }
            />
            <CardBody className="pt-2">
              {!logsLoading && logs.length === 0 && (
                <EmptyState icon={ClipboardList} title="No activity yet" description="Admin actions will be recorded here." />
              )}
              <div className="space-y-3">
                {logs.slice(0, 6).map((log) => (
                  <div key={log.id} className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-navy-900/5 text-[11px] font-bold text-navy-900">
                      {initials(log.admin_name ?? "AD")}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm text-slate-600">
                        <span className="font-medium text-slate-800">{log.admin_name ?? "An admin"}</span>{" "}
                        {ACTION_LABELS[log.action] ?? log.action}
                        {log.target_label && <span className="text-slate-500"> — {log.target_label}</span>}
                      </p>
                      <p className="text-xs text-slate-400">{formatDateTime(log.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHeader title="Quick links" />
          <CardBody className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <QuickLink to="/admin/users" icon={Users} title="Manage users" desc="Create, edit, and adjust customers" />
            <QuickLink to="/admin/transactions" icon={Receipt} title="Manage transactions" desc="Add, edit, delete transactions" />
            <QuickLink to="/admin/audit-log" icon={ClipboardList} title="Audit log" desc="Review every admin action" />
          </CardBody>
        </Card>
      </div>
    </AppShell>
  );
}

function QuickLink({ to, icon: Icon, title, desc }: { to: string; icon: typeof Users; title: string; desc: string }) {
  return (
    <Link to={to} className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 transition-colors hover:border-brand-300 hover:bg-brand-50/40">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
        <Icon className="size-5" />
      </div>
      <div>
        <p className="text-sm font-semibold text-slate-800">{title}</p>
        <p className="text-xs text-slate-500">{desc}</p>
      </div>
    </Link>
  );
}
