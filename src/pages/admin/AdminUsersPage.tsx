import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, UserPlus, Landmark, Pencil, ChevronRight, ShieldAlert, Users as UsersIcon } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { adminNav } from "@/components/layout/navConfig";
import { useAdminUsers } from "@/hooks/useAdminUsers";
import { Card, CardBody } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { RoleBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LineSkeleton } from "@/components/ui/Spinner";
import { UserFormModal } from "@/components/admin/UserFormModal";
import { BalanceEditModal } from "@/components/admin/BalanceEditModal";
import { WithdrawalMessageModal } from "@/components/admin/WithdrawalMessageModal";
import { formatCurrency, initials, maskIban } from "@/lib/utils";
import type { Profile, Role, UserWithAccount } from "@/types/database";

export function AdminUsersPage() {
  const { users, loading, refresh } = useAdminUsers();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<Role | "all">("all");

  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<Profile | null>(null);
  const [balanceUser, setBalanceUser] = useState<UserWithAccount | null>(null);
  const [withdrawalUser, setWithdrawalUser] = useState<UserWithAccount | null>(null);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (role !== "all" && u.role !== role) return false;
      if (query) {
        const q = query.toLowerCase();
        if (!u.full_name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [users, role, query]);

  return (
    <AppShell navItems={adminNav} title="Users">
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">Manage users, roles, and accounts.</p>
          <Button className="w-full sm:w-auto" onClick={() => setCreateOpen(true)}>
            <UserPlus className="size-4" /> Create user
          </Button>
        </div>

        <Card>
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input label="Search" placeholder="Search by name or email..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="w-full sm:w-48">
              <Select label="Role" value={role} onChange={(e) => setRole(e.target.value as typeof role)}>
                <option value="all">All roles</option>
                <option value="customer">Customer</option>
                <option value="admin">Admin</option>
              </Select>
            </div>
          </CardBody>
        </Card>

        <Card>
          {loading && (
            <CardBody className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <LineSkeleton key={i} className="h-14" />
              ))}
            </CardBody>
          )}

          {!loading && filtered.length === 0 && (
            <CardBody>
              <EmptyState icon={query || role !== "all" ? Search : UsersIcon} title="No users found" description="Try a different search or create a new user." />
            </CardBody>
          )}

          {!loading && filtered.length > 0 && (
            <>
              <div className="divide-y divide-slate-100 md:hidden">
                {filtered.map((u) => {
                  const account = u.demo_accounts?.[0];
                  return (
                    <div key={u.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                            style={{ backgroundColor: u.avatar_color }}
                          >
                            {initials(u.full_name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-800">{u.full_name}</p>
                            <p className="truncate text-xs text-slate-400">{u.email}</p>
                          </div>
                        </div>
                        <RoleBadge role={u.role} />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-mono">{account ? maskIban(account.iban) : "No account"}</span>
                        <span className="text-sm font-semibold tabular-nums text-slate-800">
                          {account ? formatCurrency(account.balance) : "—"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-1 border-t border-slate-100 pt-2">
                        {account && (
                          <>
                            <button
                              onClick={() => setBalanceUser(u)}
                              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-brand-600"
                            >
                              <Landmark className="size-3.5" /> Balance
                            </button>
                            <button
                              onClick={() => setWithdrawalUser(u)}
                              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-amber-600"
                            >
                              <ShieldAlert className="size-3.5" /> Restrictions
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => setEditUser(u)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-brand-600"
                        >
                          <Pencil className="size-3.5" /> Edit
                        </button>
                        <Link
                          to={`/admin/users/${u.id}`}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50"
                        >
                          Details <ChevronRight className="size-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
                      <th className="px-5 py-3">User</th>
                      <th className="px-5 py-3">Role</th>
                      <th className="px-5 py-3">Account</th>
                      <th className="px-5 py-3">Balance</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((u) => {
                      const account = u.demo_accounts?.[0];
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <span
                                className="flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                                style={{ backgroundColor: u.avatar_color }}
                              >
                                {initials(u.full_name)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-medium text-slate-800">{u.full_name}</p>
                                <p className="truncate text-xs text-slate-400">{u.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            <RoleBadge role={u.role} />
                          </td>
                          <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                            {account ? maskIban(account.iban) : "—"}
                          </td>
                          <td className="px-5 py-3.5 font-medium text-slate-700">
                            {account ? formatCurrency(account.balance) : "—"}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-1">
                              {account && (
                                <>
                                  <button
                                    onClick={() => setBalanceUser(u)}
                                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
                                    title="Adjust balance"
                                  >
                                    <Landmark className="size-4" />
                                  </button>
                                  <button
                                    onClick={() => setWithdrawalUser(u)}
                                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-amber-600"
                                    title="Withdrawal & transfer restrictions"
                                  >
                                    <ShieldAlert className="size-4" />
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => setEditUser(u)}
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
                                title="Edit profile"
                              >
                                <Pencil className="size-4" />
                              </button>
                              <Link
                                to={`/admin/users/${u.id}`}
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
                                title="View details"
                              >
                                <ChevronRight className="size-4" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Card>
      </div>

      <UserFormModal open={createOpen} onClose={() => setCreateOpen(false)} onSuccess={refresh} />
      <UserFormModal open={Boolean(editUser)} onClose={() => setEditUser(null)} onSuccess={refresh} user={editUser} />
      <BalanceEditModal
        open={Boolean(balanceUser)}
        onClose={() => setBalanceUser(null)}
        account={balanceUser?.demo_accounts?.[0] ?? null}
        onSuccess={refresh}
      />
      <WithdrawalMessageModal
        open={Boolean(withdrawalUser)}
        onClose={() => setWithdrawalUser(null)}
        account={withdrawalUser?.demo_accounts?.[0] ?? null}
        onSuccess={refresh}
      />
    </AppShell>
  );
}
