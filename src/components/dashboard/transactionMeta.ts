import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowLeftRight,
  ShoppingBag,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import type { TransactionType } from "@/types/database";

export const transactionMeta: Record<TransactionType, { label: string; icon: LucideIcon; tone: string }> = {
  deposit: { label: "Deposit", icon: ArrowDownToLine, tone: "bg-accent-100 text-accent-700" },
  withdrawal: { label: "Withdrawal", icon: ArrowUpFromLine, tone: "bg-amber-100 text-amber-700" },
  transfer: { label: "Transfer", icon: ArrowLeftRight, tone: "bg-brand-100 text-brand-700" },
  payment: { label: "Payment", icon: ShoppingBag, tone: "bg-slate-200 text-slate-700" },
  refund: { label: "Refund", icon: Undo2, tone: "bg-accent-100 text-accent-700" },
};
