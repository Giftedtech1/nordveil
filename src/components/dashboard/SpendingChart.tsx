import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCurrency } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";
import { BarChart3 } from "lucide-react";
import type { DemoTransaction } from "@/types/database";

interface MonthBucket {
  key: string;
  label: string;
  income: number;
  expense: number;
}

function buildBuckets(transactions: DemoTransaction[], months = 6): MonthBucket[] {
  const now = new Date();
  const buckets: MonthBucket[] = [];

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString("en-US", { month: "short" }),
      income: 0,
      expense: 0,
    });
  }

  const byKey = new Map(buckets.map((b) => [b.key, b]));

  for (const tx of transactions) {
    if (tx.status === "failed") continue;
    const d = new Date(tx.transaction_date);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const bucket = byKey.get(key);
    if (!bucket) continue;
    if (tx.amount >= 0) bucket.income += tx.amount;
    else bucket.expense += Math.abs(tx.amount);
  }

  return buckets;
}

function ChartTooltip({ active, payload, label, currency = "USD" }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
      <p className="mb-1.5 font-semibold text-slate-700">{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} className="flex items-center gap-1.5" style={{ color: p.fill }}>
          <span className="inline-block size-2 rounded-full" style={{ backgroundColor: p.fill }} />
          {p.dataKey === "income" ? "Income" : "Expenses"}: {formatCurrency(p.value, currency)}
        </p>
      ))}
    </div>
  );
}

export function SpendingChart({ transactions, currency = "USD" }: { transactions: DemoTransaction[]; currency?: string }) {
  const data = useMemo(() => buildBuckets(transactions), [transactions]);
  const hasData = data.some((b) => b.income > 0 || b.expense > 0);

  if (!hasData) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No spending data yet"
        description="Add a transaction to see income vs. expenses over time."
      />
    );
  }

  return (
    <div className="h-56 w-full sm:h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={4} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#94a3b8" }} />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 12, fill: "#94a3b8" }}
            tickFormatter={(v) => formatCurrency(v, currency).replace(/[.,]00$/, "")}
            width={64}
          />
          <Tooltip content={<ChartTooltip currency={currency} />} cursor={{ fill: "#f1f5f9" }} />
          <Bar dataKey="income" fill="#0fa571" radius={[6, 6, 0, 0]} maxBarSize={22} />
          <Bar dataKey="expense" fill="#1e3a6b" radius={[6, 6, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
