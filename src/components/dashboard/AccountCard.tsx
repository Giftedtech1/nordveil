import { CreditCard, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { formatCurrency, maskIban } from "@/lib/utils";
import type { DemoAccount } from "@/types/database";

export function AccountCard({ account }: { account: DemoAccount }) {
  const [reveal, setReveal] = useState(false);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-950 via-navy-900 to-brand-800 p-5 text-white shadow-[var(--shadow-card)] sm:p-7">
      <div className="pointer-events-none absolute -right-14 -top-14 size-56 rounded-full bg-white/5" />
      <div className="pointer-events-none absolute -bottom-20 -left-10 size-56 rounded-full bg-accent-500/10" />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-200">{account.account_name}</p>
          <p className="mt-1 flex items-center gap-2 font-mono text-xs text-white/90 sm:text-sm">
            <span className="break-all">{reveal ? account.iban : maskIban(account.iban)}</span>
            <button
              onClick={() => setReveal((v) => !v)}
              className="shrink-0 text-brand-300 hover:text-white"
              aria-label={reveal ? "Hide IBAN" : "Reveal IBAN"}
            >
              {reveal ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            </button>
          </p>
        </div>
        <CreditCard className="size-6 shrink-0 text-brand-300" />
      </div>

      <div className="relative mt-6 flex flex-wrap items-end justify-between gap-4 sm:mt-8">
        <div>
          <p className="text-xs text-brand-200">Current balance</p>
          <p className="font-display text-2xl font-bold tracking-tight sm:text-4xl">
            {formatCurrency(account.balance, account.currency)}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-xs text-brand-200">Available balance</p>
          <p className="font-display text-base font-semibold text-white/90 sm:text-lg">
            {formatCurrency(account.available_balance, account.currency)}
          </p>
        </div>
      </div>
    </div>
  );
}
