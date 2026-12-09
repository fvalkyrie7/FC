import type { Market } from "./types";

export function formatPrice(amount: number | null | undefined, market: Pick<Market, "currency_code" | "locale">) {
  if (amount == null) return "";
  const whole = Number.isInteger(Number(amount));
  return new Intl.NumberFormat(market.locale, {
    style: "currency",
    currency: market.currency_code,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(Number(amount));
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
}

export const ORDER_STATUS: Record<string, string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid",
  processing: "Being prepared",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};
