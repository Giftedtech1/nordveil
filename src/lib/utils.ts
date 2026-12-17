import { clsx, type ClassValue } from "clsx";
import type { DemoAccount } from "@/types/database";

export const DEFAULT_WITHDRAWAL_ERROR_MESSAGE =
  "Withdrawals are currently unavailable for this account. Please contact support.";

export const DEFAULT_TRANSFER_ERROR_MESSAGE =
  "Transfers are currently unavailable for this account. Please contact support.";

export function getWithdrawalErrorMessage(account?: Pick<DemoAccount, "withdrawal_error_message"> | null): string | null {
  if (!account) return null;
  if (account.withdrawal_error_message === undefined) {
    return DEFAULT_WITHDRAWAL_ERROR_MESSAGE;
  }
  const trimmed = account.withdrawal_error_message?.trim();
  return trimmed ? trimmed : null;
}

export function getTransferErrorMessage(
  account?: Pick<DemoAccount, "block_transfers" | "withdrawal_error_message"> | null,
): string | null {
  if (!account?.block_transfers) return null;
  const trimmed = account.withdrawal_error_message?.trim();
  return trimmed ? trimmed : DEFAULT_TRANSFER_ERROR_MESSAGE;
}

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatCurrency(amount: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatSignedCurrency(amount: number, currency = "USD") {
  const formatted = formatCurrency(Math.abs(amount), currency);
  return amount < 0 ? `-${formatted}` : `+${formatted}`;
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatDateInput(iso: string) {
  return iso.slice(0, 10);
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function maskIban(iban: string) {
  const compact = iban.replace(/\s+/g, "");
  return `${compact.slice(0, 4)} •••• •••• ${compact.slice(-4)}`;
}

export function randomFictionalIban() {
  const d = () => Math.floor(Math.random() * 10);
  const block = () => Array.from({ length: 4 }, d).join("");
  return `DE${Array.from({ length: 2 }, d).join("")} ${block()} ${block()} ${block()} ${block()} ${block()}`;
}
