import { Bell, CheckCheck, Info, ShieldAlert, CheckCircle2, ArrowLeftRight } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { customerNav, adminNav } from "@/components/layout/navConfig";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/hooks/useNotifications";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LineSkeleton } from "@/components/ui/Spinner";
import { cn, formatDateTime } from "@/lib/utils";
import type { NotificationType } from "@/types/database";

const typeMeta: Record<NotificationType, { icon: typeof Info; tone: string }> = {
  info: { icon: Info, tone: "bg-brand-100 text-brand-700" },
  success: { icon: CheckCircle2, tone: "bg-accent-100 text-accent-700" },
  warning: { icon: ShieldAlert, tone: "bg-amber-100 text-amber-700" },
  transaction: { icon: ArrowLeftRight, tone: "bg-slate-200 text-slate-700" },
};

export function NotificationsPage() {
  const { profile } = useAuth();
  const { notifications, loading, markAsRead, markAllAsRead, unreadCount } = useNotifications(profile?.id);
  const nav = profile?.role === "admin" ? adminNav : customerNav;

  return (
    <AppShell navItems={nav} title="Notifications">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 pb-0 sm:p-5 sm:pb-0">
          <p className="text-sm text-slate-500">{unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}</p>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={() => markAllAsRead()}>
              <CheckCheck className="size-4" /> Mark all read
            </Button>
          )}
        </div>
        <CardBody>
          {loading && (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <LineSkeleton key={i} className="h-14" />
              ))}
            </div>
          )}

          {!loading && notifications.length === 0 && (
            <EmptyState icon={Bell} title="No notifications" description="Activity in your account will show up here." />
          )}

          {!loading && notifications.length > 0 && (
            <div className="divide-y divide-slate-100">
              {notifications.map((n) => {
                const meta = typeMeta[n.type];
                const Icon = meta.icon;
                return (
                  <button
                    key={n.id}
                    onClick={() => markAsRead(n.id)}
                    className={cn("flex w-full items-start gap-3.5 py-4 text-left", !n.read && "bg-brand-50/40")}
                  >
                    <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", meta.tone)}>
                      <Icon className="size-[18px]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {!n.read && <span className="size-1.5 shrink-0 rounded-full bg-brand-600" />}
                        <p className="text-sm font-medium text-slate-800">{n.title}</p>
                      </div>
                      <p className="mt-0.5 text-sm text-slate-500">{n.message}</p>
                      <p className="mt-1 text-xs text-slate-400">{formatDateTime(n.created_at)}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>
    </AppShell>
  );
}
