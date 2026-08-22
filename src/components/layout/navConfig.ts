import {
  LayoutDashboard,
  ArrowLeftRight,
  UserCircle,
  Settings,
  Bell,
  Users,
  ClipboardList,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

export const customerNav: NavItem[] = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, end: true },
  { label: "Transactions", to: "/transactions", icon: ArrowLeftRight },
  { label: "Notifications", to: "/notifications", icon: Bell },
  { label: "Profile", to: "/profile", icon: UserCircle },
  { label: "Settings", to: "/settings", icon: Settings },
];

export const adminNav: NavItem[] = [
  { label: "Overview", to: "/admin", icon: LayoutDashboard, end: true },
  { label: "Users", to: "/admin/users", icon: Users },
  { label: "Transactions", to: "/admin/transactions", icon: ArrowLeftRight },
  { label: "Audit Log", to: "/admin/audit-log", icon: ClipboardList },
  { label: "Settings", to: "/settings", icon: Settings },
];

export const brandIcon = ShieldCheck;
