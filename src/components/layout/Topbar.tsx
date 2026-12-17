import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, Bell, LogOut, UserCircle, Settings, ChevronDown } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/hooks/useNotifications";
import { useClickOutside } from "@/hooks/useClickOutside";
import { initials, formatDateTime } from "@/lib/utils";
import { RoleBadge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

export function Topbar({ title, onOpenMobileNav }: { title: string; onOpenMobileNav: () => void }) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications(profile?.id);

  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useClickOutside(bellRef, () => setBellOpen(false));
  useClickOutside(menuRef, () => setMenuOpen(false));

  async function handleSignOut() {
    await signOut();
    navigate("/login");
  }

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:gap-4 sm:px-6 sm:py-3.5">
      <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
        <button
          onClick={onOpenMobileNav}
          className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </button>
        <h1 className="truncate font-display text-lg font-semibold text-slate-900 sm:text-xl">{title}</h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative" ref={bellRef}>
          <button
            onClick={() => setBellOpen((v) => !v)}
            className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Notifications"
          >
            <Bell className="size-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <div className="animate-in fixed inset-x-3 top-16 z-40 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80">
              <div className="flex items-center justify-between px-3 py-2">
                <p className="text-sm font-semibold text-slate-800">Notifications</p>
                {unreadCount > 0 && (
                  <button onClick={() => markAllAsRead()} className="text-xs font-medium text-brand-600 hover:underline">
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto scrollbar-thin">
                {notifications.length === 0 && (
                  <p className="px-3 py-6 text-center text-sm text-slate-400">You're all caught up.</p>
                )}
                {notifications.slice(0, 8).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => markAsRead(n.id)}
                    className={cn(
                      "flex w-full flex-col gap-0.5 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50",
                      !n.read && "bg-brand-50/60",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {!n.read && <span className="size-1.5 shrink-0 rounded-full bg-brand-600" />}
                      <span className="text-sm font-medium text-slate-800">{n.title}</span>
                    </div>
                    <span className="line-clamp-2 pl-3.5 text-xs text-slate-500">{n.message}</span>
                    <span className="pl-3.5 text-[11px] text-slate-400">{formatDateTime(n.created_at)}</span>
                  </button>
                ))}
              </div>
              <Link
                to="/notifications"
                onClick={() => setBellOpen(false)}
                className="mt-1 block rounded-lg px-3 py-2 text-center text-xs font-medium text-brand-600 hover:bg-slate-50"
              >
                View all notifications
              </Link>
            </div>
          )}
        </div>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-slate-100"
          >
            <span
              className="flex size-8 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: profile?.avatar_color ?? "#2850c2" }}
            >
              {initials(profile?.full_name ?? "User")}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-medium leading-none text-slate-800">{profile?.full_name}</span>
            </span>
            <ChevronDown className="hidden size-4 text-slate-400 sm:block" />
          </button>

          {menuOpen && (
            <div className="animate-in absolute right-0 z-40 mt-2 w-56 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              <div className="px-3 py-2">
                <p className="truncate text-sm font-semibold text-slate-800">{profile?.full_name}</p>
                <p className="truncate text-xs text-slate-500">{profile?.email}</p>
                {profile?.role && (
                  <div className="mt-2">
                    <RoleBadge role={profile.role} />
                  </div>
                )}
              </div>
              <hr className="my-1 border-slate-100" />
              <Link
                to="/profile"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
              >
                <UserCircle className="size-4" /> Profile
              </Link>
              <Link
                to="/settings"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
              >
                <Settings className="size-4" /> Settings
              </Link>
              <hr className="my-1 border-slate-100" />
              <button
                onClick={handleSignOut}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <LogOut className="size-4" /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
