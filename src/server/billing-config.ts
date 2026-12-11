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
// Return only variable names and fixed reasons, never credential values.
export function billingConfigurationIssues() {
  const issues: string[] = [];
  for (const key of [
    "BILLING_ENABLED",
    "BILLING_WEBHOOKS_ENABLED",
    "BILLING_RECONCILIATION_ENABLED",
  ])
    if (process.env[key] !== "true") issues.push(key + ":expected_true");
  for (const key of [
    "MERCADO_PAGO_ACCESS_TOKEN",
    "MERCADO_PAGO_WEBHOOK_SECRET",
  ])
    if (!process.env[key]?.trim()) issues.push(key + ":missing");
  if ((process.env.ENTITLEMENTS_CRON_SECRET?.length ?? 0) < 32)
    issues.push("ENTITLEMENTS_CRON_SECRET:minimum_32_characters");
  try {
    const url = new URL(process.env.APP_URL || "");
    if (url.protocol !== "https:" || url.hostname === "localhost")
      issues.push("APP_URL:public_https_required");
  } catch {
    issues.push("APP_URL:public_https_required");
  }
  if (!billingLiveMode()) {
    for (const key of [
      "MERCADO_PAGO_PLAN_PRO_ID",
      "MERCADO_PAGO_PLAN_BUSINESS_ID",
    ])
      if (
        !process.env[key] ||
        Object.values(sourcePlans).includes(process.env[key]!)
      )
        issues.push(key + ":test_plan_required");
  }
  return issues;
}
export function billingCreationEnabled() {
  return billingConfigurationIssues().length === 0;
}
