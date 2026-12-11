import { mp } from "../src/server/mercadopago";
import {
  sourcePlanId,
  assertCataloguePlan,
  billingCreationEnabled,
} from "../src/server/billing-config";
import { serverDb } from "../src/server/db";
process.loadEnvFile(".env");
(async () => {
  if (process.env.BILLING_ENABLED === "true")
    throw new Error("Verificação somente com cobranças desativadas.");
  const merchant = await mp("/users/me");
  const db = serverDb();
  for (const planId of ["pro", "business"]) {
    const local = await db
      .from("plans")
      .select("price_cents")
      .eq("id", planId)
      .single();
    if (local.error)
      throw new Error("Não foi possível consultar o plano local.");
    const id = sourcePlanId(planId),
      remote = await mp("/preapproval_plan/" + encodeURIComponent(id));
    assertCataloguePlan(
      remote,
      id,
      local.data.price_cents,
      String(merchant.id),
    );
    console.log(
      JSON.stringify({
        plan: planId,
        id,
        amountCents: local.data.price_cents,
        monthly: true,
        verified: true,
      }),
    );
  }
  const schema = await db
    .from("subscriptions")
    .select("source_plan_id", { head: true, count: "exact" })
    .limit(0);
  console.log(
    JSON.stringify({
      billingEnabled: billingCreationEnabled(),
      webhooksEnabled: process.env.BILLING_WEBHOOKS_ENABLED === "true",
      reconciliationEnabled:
        process.env.BILLING_RECONCILIATION_ENABLED === "true",
      migration19Applied: !schema.error,
      testEnvironmentConfigured:
        process.env.MERCADO_PAGO_ENVIRONMENT === "test",
    }),
  );
})().catch((e) => {
  console.error(e instanceof Error ? e.message : "Falha na verificação.");
  process.exitCode = 1;
});
