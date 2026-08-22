import { useMemo, useState } from "react";
import { Search, Receipt, SlidersHorizontal } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { customerNav } from "@/components/layout/navConfig";
import { useAuth } from "@/contexts/AuthContext";
import { useAccount } from "@/hooks/useAccount";
import { useTransactions } from "@/hooks/useTransactions";
import { Card, CardBody } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { TransactionRow } from "@/components/dashboard/TransactionRow";
import { EmptyState } from "@/components/ui/EmptyState";
import { LineSkeleton } from "@/components/ui/Spinner";
import type { TransactionStatus, TransactionType } from "@/types/database";

export function TransactionsPage() {
  const { profile } = useAuth();
  const { account } = useAccount(profile?.id);
  const { transactions, loading } = useTransactions(account?.id);

  const [query, setQuery] = useState("");
  const [type, setType] = useState<TransactionType | "all">("all");
  const [status, setStatus] = useState<TransactionStatus | "all">("all");

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (type !== "all" && tx.type !== type) return false;
      if (status !== "all" && tx.status !== status) return false;
      if (query && !tx.description.toLowerCase().includes(query.toLowerCase()) && !tx.counterparty?.toLowerCase().includes(query.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [transactions, type, status, query]);

  return (
    <AppShell navItems={customerNav} title="Transactions">
      <div className="space-y-5">
        <Card>
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                label="Search"
                placeholder="Search description or counterparty..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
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
          <CardBody>
            {loading && (
              <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <LineSkeleton key={i} className="h-12" />
                ))}
              </div>
            )}

            {!loading && filtered.length === 0 && (
              <EmptyState
                icon={transactions.length === 0 ? Receipt : Search}
                title={transactions.length === 0 ? "No transactions yet" : "No matching transactions"}
                description={
                  transactions.length === 0
                    ? "Use “Add transaction” or “Send money” from the dashboard to get started."
                    : "Try adjusting your search or filters."
                }
              />
            )}

            {!loading && filtered.length > 0 && (
              <div className="divide-y divide-slate-100">
                {filtered.map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} currency={account?.currency} />
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        {!loading && filtered.length > 0 && (
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <SlidersHorizontal className="size-3.5" /> Showing {filtered.length} of {transactions.length} transactions
          </p>
        )}
      </div>
    </AppShell>
  );
}
