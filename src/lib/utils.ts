import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatCurrency(amount: number, currency = "EUR") {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatSignedCurrency(amount: number, currency = "EUR") {
  const formatted = formatCurrency(Math.abs(amount), currency);
  return amount < 0 ? `-${formatted}` : `+${formatted}`;
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-IE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-IE", {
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
