import type { PlanId } from "./commerce";
export function entitlementAfterExpiry(
  paidUntil: string | null,
  cancelAtEnd: boolean,
  now = new Date(),
) {
  if (!paidUntil) return "free";
  const end = new Date(paidUntil).getTime();
  if (now.getTime() < end) return "paid";
  if (!cancelAtEnd && now.getTime() < end + 7 * 86400000) return "grace";
  return "free";
}
export function nextMonth(iso: string) {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) throw new Error("Data inválida");
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 1);
  const days = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  date.setUTCDate(Math.min(day, days));
  return date.toISOString();
}
export function planChange(current: PlanId, target: PlanId) {
  const rank = { free: 0, pro: 1, business: 2 };
  return rank[target] > rank[current]
    ? current === "free"
      ? "after_payment"
      : "immediate_next_price"
    : "at_period_end";
}
