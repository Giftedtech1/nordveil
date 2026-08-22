import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  icon: Icon,
  label,
  value,
  tone = "slate",
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  tone?: "slate" | "green" | "red" | "blue";
  hint?: string;
}) {
  const toneClasses = {
    slate: "bg-slate-100 text-slate-600",
    green: "bg-accent-100 text-accent-700",
    red: "bg-red-100 text-red-600",
    blue: "bg-brand-100 text-brand-700",
  }[tone];

  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", toneClasses)}>
        <Icon className="size-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="truncate font-display text-xl font-bold text-slate-900">{value}</p>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}
