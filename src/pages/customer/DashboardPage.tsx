import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Send, Plus, TrendingUp, TrendingDown, Receipt, ArrowRight } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { customerNav } from "@/components/layout/navConfig";
import { useAuth } from "@/contexts/AuthContext";
import { useAccount } from "@/hooks/useAccount";
import { useTransactions } from "@/hooks/useTransactions";
import { AccountCard } from "@/components/dashboard/AccountCard";
import { StatCard } from "@/components/dashboard/StatCard";
import { SpendingChart } from "@/components/dashboard/SpendingChart";
import { TransactionRow } from "@/components/dashboard/TransactionRow";
import { SendMoneyModal } from "@/components/dashboard/SendMoneyModal";
import { AddTransactionModal } from "@/components/dashboard/AddTransactionModal";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { CardSkeleton, LineSkeleton } from "@/components/ui/Spinner";
import { formatCurrency } from "@/lib/utils";

export function DashboardPage() {
  const { profile } = useAuth();
  const { account, loading: accountLoading, refresh: refreshAccount } = useAccount(profile?.id);
  const { transactions, loading: txLoading, refresh: refreshTx } = useTransactions(account?.id);

  const [sendOpen, setSendOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const { income, expense } = useMemo(() => {
    const thisMonth = new Date();
    const income = transactions
      .filter((t) => t.status !== "failed" && t.amount > 0 && sameMonth(t.transaction_date, thisMonth))
      .reduce((sum, t) => sum + t.amount, 0);
    const expense = transactions
      .filter((t) => t.status !== "failed" && t.amount < 0 && sameMonth(t.transaction_date, thisMonth))
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    return { income, expense };
  }, [transactions]);

  function refreshAll() {
    refreshAccount();
    refreshTx();
  }

  const loading = accountLoading || txLoading;

  return (
    <AppShell navItems={customerNav} title={`Welcome, ${profile?.full_name?.split(" ")[0] ?? "there"}`}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">Here's what's happening in your account.</p>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button variant="outline" className="w-full sm:w-auto" onClick={() => setAddOpen(true)} disabled={!account}>
              <Plus className="size-4 shrink-0" /> Add transaction
            </Button>
            <Button className="w-full sm:w-auto" onClick={() => setSendOpen(true)} disabled={!account}>
              <Send className="size-4 shrink-0" /> Send money
            </Button>
          </div>
        </div>

        {accountLoading && <CardSkeleton className="h-44" />}

        {!accountLoading && !account && (
          <Card>
            <CardBody>
              <EmptyState
                title="No account yet"
                description="An administrator hasn't set up an account for you yet."
              />
            </CardBody>
          </Card>
        )}

        {account && <AccountCard account={account} />}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard icon={TrendingUp} label="Income this month" value={formatCurrency(income, account?.currency)} tone="green" />
          <StatCard icon={TrendingDown} label="Expenses this month" value={formatCurrency(expense, account?.currency)} tone="red" />
          <StatCard icon={Receipt} label="Transactions" value={String(transactions.length)} tone="blue" hint="all time" />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <CardHeader title="Income vs. expenses" subtitle="Last 6 months" />
            <CardBody>
              {txLoading ? (
                <div className="space-y-2">
                  <LineSkeleton className="h-56" />
                </div>
              ) : (
                <SpendingChart transactions={transactions} currency={account?.currency} />
              )}
            </CardBody>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader
              title="Recent transactions"
              action={
                <Link to="/transactions" className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline">
                  View all <ArrowRight className="size-3.5" />
                </Link>
              }
            />
            <CardBody className="pt-2">
              {loading && (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <LineSkeleton key={i} className="h-10" />
                  ))}
                </div>
              )}
              {!loading && transactions.length === 0 && (
                <EmptyState icon={Receipt} title="No transactions yet" description="Add your first transaction to get started." />
              )}
              {!loading && (
                <div className="divide-y divide-slate-100">
                  {transactions.slice(0, 6).map((tx) => (
                    <TransactionRow key={tx.id} tx={tx} currency={account?.currency} />
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      {account && (
        <>
          <SendMoneyModal open={sendOpen} onClose={() => setSendOpen(false)} account={account} onSuccess={refreshAll} />
          <AddTransactionModal open={addOpen} onClose={() => setAddOpen(false)} account={account} onSuccess={refreshAll} />
        </>
      )}
    </AppShell>
  );
}

function sameMonth(iso: string, ref: Date) {
  const d = new Date(iso);
  return d.getMonth() === ref.getMonth() && d.getFullYear() === ref.getFullYear();
}
