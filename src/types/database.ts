export type Role = "admin" | "customer";

export type TransactionType = "deposit" | "withdrawal" | "transfer" | "payment" | "refund";

export type TransactionStatus = "pending" | "completed" | "failed";

export type NotificationType = "info" | "success" | "warning" | "transaction";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  phone: string | null;
  avatar_color: string;
  created_at: string;
  updated_at: string;
}

export interface DemoAccount {
  id: string;
  user_id: string;
  iban: string;
  account_name: string;
  currency: string;
  balance: number;
  available_balance: number;
  withdrawal_error_message?: string | null;
  block_transfers?: boolean;
  created_at: string;
  updated_at: string;
}

export interface DemoTransaction {
  id: string;
  account_id: string;
  type: TransactionType;
  status: TransactionStatus;
  amount: number;
  description: string;
  counterparty: string | null;
  category: string | null;
  transaction_date: string;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  admin_id: string | null;
  admin_name: string | null;
  action: string;
  target_table: string;
  target_id: string | null;
  target_label: string | null;
  previous_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  created_at: string;
}

/** Convenience joined shape used across the admin views. */
export interface UserWithAccount extends Profile {
  demo_accounts: DemoAccount[];
}
