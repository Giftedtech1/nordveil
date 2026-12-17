import { formatDate, formatSignedCurrency, cn } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/Badge";
import { transactionMeta } from "./transactionMeta";
import type { DemoTransaction } from "@/types/database";

export function TransactionRow({ tx, currency = "USD" }: { tx: DemoTransaction; currency?: string }) {
  const meta = transactionMeta[tx.type];
  const Icon = meta.icon;
  const positive = tx.amount >= 0;

  return (
    <div className="flex items-center gap-3 py-3">
      <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", meta.tone)}>
        <Icon className="size-[18px]" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-800">{tx.description}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-400">
          <span>{meta.label}</span>
          <span aria-hidden>·</span>
          <span>{formatDate(tx.transaction_date)}</span>
          {tx.counterparty && (
            <>
              <span aria-hidden>·</span>
              <span className="max-w-full truncate">{tx.counterparty}</span>
            </>
          )}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className={cn("text-sm font-semibold tabular-nums", positive ? "text-accent-700" : "text-slate-800")}>
          {formatSignedCurrency(tx.amount, currency)}
        </span>
        <StatusBadge status={tx.status} />
      </div>
    </div>
  );
}
