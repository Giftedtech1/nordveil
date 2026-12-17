import { useMemo, useState } from "react";
import { ClipboardList, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { adminNav } from "@/components/layout/navConfig";
import { useAuditLogs } from "@/hooks/useAuditLogs";
import { Card, CardBody } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LineSkeleton } from "@/components/ui/Spinner";
import { formatCurrency, formatDateTime } from "@/lib/utils";

const ACTION_LABELS: Record<string, { label: string; tone: "green" | "blue" | "amber" | "red" | "slate" }> = {
  balance_update: { label: "Balance updated", tone: "green" },
  withdrawal_message_update: { label: "Restrictions updated", tone: "amber" },
  transfer_block_update: { label: "Transfer block updated", tone: "amber" },
  transaction_create: { label: "Transaction created", tone: "blue" },
  transaction_update: { label: "Transaction updated", tone: "amber" },
  transaction_delete: { label: "Transaction deleted", tone: "red" },
  user_create: { label: "User created", tone: "blue" },
  user_update: { label: "User updated", tone: "amber" },
};

export function AdminAuditLogPage() {
  const { logs, loading } = useAuditLogs();
  const [query, setQuery] = useState("");
  const [action, setAction] = useState("all");

  const filtered = useMemo(() => {
    return logs.filter((log) => {
      if (action !== "all" && log.action !== action) return false;
      if (query) {
        const q = query.toLowerCase();
        if (!log.target_label?.toLowerCase().includes(q) && !log.admin_name?.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [logs, action, query]);

  return (
    <AppShell navItems={adminNav} title="Audit log">
      <div className="space-y-5">
        <p className="text-sm text-slate-500">A record of every admin action.</p>

        <Card>
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input label="Search" placeholder="Search by admin or target..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="w-full sm:w-56">
              <Select label="Action" value={action} onChange={(e) => setAction(e.target.value)}>
                <option value="all">All actions</option>
                {Object.entries(ACTION_LABELS).map(([key, v]) => (
                  <option key={key} value={key}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </div>
          </CardBody>
        </Card>

        <Card>
          {loading && (
            <CardBody className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <LineSkeleton key={i} className="h-14" />
              ))}
            </CardBody>
          )}

          {!loading && filtered.length === 0 && (
            <CardBody>
              <EmptyState icon={query ? Search : ClipboardList} title="No audit entries" description="Admin actions like balance changes will appear here." />
            </CardBody>
          )}

          {!loading && filtered.length > 0 && (
            <div className="divide-y divide-slate-100">
              {filtered.map((log) => {
                const meta = ACTION_LABELS[log.action] ?? { label: log.action, tone: "slate" as const };
                return (
                  <div key={log.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3.5 sm:gap-3 sm:px-5 sm:py-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        {log.target_label && <span className="truncate text-sm font-medium text-slate-700">{log.target_label}</span>}
                      </div>
                      {log.action === "balance_update" && (
                        <ValueDiff previous={log.previous_value} next={log.new_value} />
                      )}
                      <p className="mt-1.5 text-xs text-slate-400">by {log.admin_name ?? "an administrator"}</p>
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">{formatDateTime(log.created_at)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}

function ValueDiff({ previous, next }: { previous: Record<string, unknown> | null; next: Record<string, unknown> | null }) {
  const prevBalance = (previous as { balance?: number })?.balance;
  const nextBalance = (next as { balance?: number })?.balance;
  if (prevBalance === undefined || nextBalance === undefined) return null;
  return (
    <p className="mt-1 text-xs text-slate-500">
      {formatCurrency(prevBalance)} <span className="text-slate-300">→</span>{" "}
      <span className="font-semibold text-navy-900">{formatCurrency(nextBalance)}</span>
    </p>
  );
}
