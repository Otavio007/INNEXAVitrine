export const sourcePlans: Record<string, string> = {
  pro: "107f1acc29c848e9ae10834234ce0fc9",
  business: "aa40dc6152cf4f84a84fb36c7b7d6135",
};
export function sourcePlanId(plan: string) {
  const id =
    plan === "pro"
      ? process.env.MERCADO_PAGO_PLAN_PRO_ID
      : plan === "business"
        ? process.env.MERCADO_PAGO_PLAN_BUSINESS_ID
        : undefined;
  const result = id || sourcePlans[plan];
  if (!result) throw new Error("Plano sem configuração de cobrança.");
  return result;
}
export function moneyCents(value: unknown) {
  const amount = Number(value);
  if (
    !Number.isFinite(amount) ||
    amount < 0 ||
    Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001
  )
    throw new Error("Valor monetário inválido.");
  return Math.round(amount * 100);
}
export function assertCataloguePlan(
  plan: any,
  expectedId: string,
  price: number,
  merchant: string,
) {
  if (
    String(plan.id) !== expectedId ||
    plan.status !== "active" ||
    moneyCents(plan.auto_recurring?.transaction_amount) !== price ||
    plan.auto_recurring?.currency_id !== "BRL" ||
    plan.auto_recurring?.frequency !== 1 ||
    plan.auto_recurring?.frequency_type !== "months" ||
    (plan.collector_id && String(plan.collector_id) !== merchant) ||
    plan.auto_recurring?.free_trial
  )
    throw new Error(
      "O plano do Mercado Pago não corresponde ao preço e à recorrência cadastrados. Confira antes de contratar.",
    );
}

export function billingLiveMode() {
  return process.env.MERCADO_PAGO_ENVIRONMENT !== "test";
}
export function billingCreationEnabled() {
  if (
    process.env.BILLING_ENABLED !== "true" ||
    process.env.BILLING_WEBHOOKS_ENABLED !== "true" ||
    process.env.BILLING_RECONCILIATION_ENABLED !== "true" ||
    !process.env.MERCADO_PAGO_ACCESS_TOKEN?.trim() ||
    !process.env.MERCADO_PAGO_WEBHOOK_SECRET?.trim() ||
    (process.env.ENTITLEMENTS_CRON_SECRET?.length ?? 0) < 32
  )
    return false;
  try {
    const url = new URL(process.env.APP_URL || "");
    if (url.protocol !== "https:" || url.hostname === "localhost") return false;
  } catch {
    return false;
  }
  if (
    !billingLiveMode() &&
    (!process.env.MERCADO_PAGO_PLAN_PRO_ID ||
      !process.env.MERCADO_PAGO_PLAN_BUSINESS_ID ||
      Object.values(sourcePlans).includes(
        process.env.MERCADO_PAGO_PLAN_PRO_ID,
      ) ||
      Object.values(sourcePlans).includes(
        process.env.MERCADO_PAGO_PLAN_BUSINESS_ID,
      ))
  )
    return false;
  return true;
}
