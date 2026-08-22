import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { TransactionStatus, Role } from "@/types/database";

const toneClasses = {
  slate: "bg-slate-100 text-slate-700",
  green: "bg-accent-100 text-accent-700",
  amber: "bg-amber-100 text-amber-700",
  red: "bg-red-100 text-red-700",
  blue: "bg-brand-100 text-brand-700",
  navy: "bg-navy-900/10 text-navy-900",
};

export function Badge({ tone = "slate", children }: { tone?: keyof typeof toneClasses; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
        toneClasses[tone],
      )}
    >
      {children}
    </span>
  );
}

const statusTone: Record<TransactionStatus, keyof typeof toneClasses> = {
  completed: "green",
  pending: "amber",
  failed: "red",
};

const statusLabel: Record<TransactionStatus, string> = {
  completed: "Completed",
  pending: "Pending",
  failed: "Failed",
};

export function StatusBadge({ status }: { status: TransactionStatus }) {
  return <Badge tone={statusTone[status]}>{statusLabel[status]}</Badge>;
}

export function RoleBadge({ role }: { role: Role }) {
  return <Badge tone={role === "admin" ? "navy" : "blue"}>{role === "admin" ? "Admin" : "Customer"}</Badge>;
}
