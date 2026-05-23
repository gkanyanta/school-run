import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "ZMW") {
  return new Intl.NumberFormat("en-ZM", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("en-ZM", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function getMonthName(month: number) {
  return new Date(2024, month - 1).toLocaleString("default", { month: "long" });
}

export function generateInvoiceNo(id: string) {
  const year = new Date().getFullYear();
  const seq = id.slice(-6).toUpperCase();
  return `INV-${year}-${seq}`;
}
