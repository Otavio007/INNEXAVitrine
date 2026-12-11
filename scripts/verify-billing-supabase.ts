import assert from "node:assert/strict";
import { randomUUID, createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { serverDb } from "../src/server/db";
import { billingStore } from "../src/server/billing-sync";
import { createBillingWebhook } from "../src/server/billing-webhook";
process.loadEnvFile(".env");
async function checked(result: any) {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}
(async () => {
  if (process.env.BILLING_ENABLED === "true")
    throw new Error("Execute somente com cobranças desativadas.");
  const admin = serverDb(),
    createdUsers: string[] = [];
  let orgId: string | undefined;
  const originalHook = process.env.BILLING_WEBHOOKS_ENABLED,
    originalSecret = process.env.MERCADO_PAGO_WEBHOOK_SECRET,
    originalMode = process.env.MERCADO_PAGO_ENVIRONMENT;
  try {
    await checked(
      await admin
        .from("subscriptions")
        .select("source_plan_id,invoice_sync_offset")
        .limit(0),
    );
    const email = "qa-billing-" + randomUUID() + "@example.invalid",
      password = randomUUID() + "aA1!";
    const user = await checked(
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      }),
    );
    createdUsers.push(user.user.id);
    const client = createClient(
      process.env.SUPABASE_URL!,
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    await checked(await client.auth.signInWithPassword({ email, password }));
    orgId = await checked(
      await client.rpc("create_organization", {
        org_name: "QA Integração financeira temporária",
        shop_name: "Loja QA",
        shop_slug: "qa-billing-" + randomUUID().slice(0, 12),
        phone: "5519999999999",
        segment_name: "retail",
      }),
    );
    const proPlan = await checked(
      await admin.from("plans").select("price_cents").eq("id", "pro").single(),
    );
    const sub = await checked(
      await admin.rpc("begin_subscription", { org: orgId, target: "pro" }),
    );
    await checked(
      await admin.rpc("prepare_billing_contract", {
        subscription_ref: sub.id,
        source_plan: "qa-source-pro",
        expected_amount: proPlan.price_cents,
        merchant: "qa-merchant",
      }),
    );
    await checked(
      await admin.rpc("claim_billing_checkout", { subscription_ref: sub.id }),
    );
    const duplicate = await admin.rpc("claim_billing_checkout", {
      subscription_ref: sub.id,
    });
    assert.ok(duplicate.error);
    let serial = 0;
    const provider: any = {
      id: "qa-preapproval-" + randomUUID(),
      external_reference: sub.id,
      collector_id: "qa-merchant",
      status: "authorized",
      last_modified: new Date().toISOString(),
      auto_recurring: {
        frequency: 1,
        frequency_type: "months",
        currency_id: "BRL",
        transaction_amount: proPlan.price_cents / 100,
      },
    };
    const invoices: Record<string, any> = {},
      payments: Record<string, any> = {};
    const fake = async (path: string, method = "GET") => {
      assert.equal(method, "GET", "Simulação não admite chamadas financeiras");
      if (path === "/preapproval/" + provider.id)
        return structuredClone(provider);
      if (path.startsWith("/authorized_payments/"))
        return structuredClone(invoices[path.split("/").pop()!]);
      if (path.startsWith("/v1/payments/"))
        return structuredClone(payments[path.split("/").pop()!]);
      throw new Error("Requisição inesperada na simulação");
    };
    process.env.BILLING_WEBHOOKS_ENABLED = "true";
    process.env.MERCADO_PAGO_WEBHOOK_SECRET = "qa-simulated-webhook-secret";
    process.env.MERCADO_PAGO_ENVIRONMENT = "test";
    const handler = createBillingWebhook({
      store: () => billingStore(admin),
      client: fake,
    });
    async function event(type: string, id: string) {
      const ts = String(Date.now()),
        requestId = "qa-" + ++serial;
      const v1 = createHmac("sha256", "qa-simulated-webhook-secret")
        .update(
          "id:" +
            id.toLowerCase() +
            ";request-id:" +
            requestId +
            ";ts:" +
            ts +
            ";",
        )
        .digest("hex");
      const result = await handler(
        new Request(
          "https://innexavitrine.vercel.app/api/webhook?data.id=" + id,
          {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "x-request-id": requestId,
              "x-signature": "ts=" + ts + ",v1=" + v1,
            },
            body: JSON.stringify({ type, data: { id } }),
          },
        ),
      );
      if (!result.ok)
        throw new Error("Falha no evento simulado: " + (await result.text()));
    }
    const plan = async () =>
      (
        await checked(
          await admin
            .from("organizations")
            .select("plan_id")
            .eq("id", orgId)
            .single(),
        )
      ).plan_id;
    await event("subscription_preapproval", provider.id);
    assert.equal(await plan(), "free");
    function invoice(suffix: string, when: Date, status = "approved") {
      const id = "qa-invoice-" + suffix,
        paymentId = "qa-payment-" + randomUUID();
      invoices[id] = {
        id,
        preapproval_id: provider.id,
        currency_id: "BRL",
        transaction_amount: provider.auto_recurring.transaction_amount,
        debit_date: when.toISOString(),
        payment: { id: paymentId },
      };
      payments[paymentId] = {
        id: paymentId,
        collector_id: "qa-merchant",
        live_mode: false,
        currency_id: "BRL",
        transaction_amount: provider.auto_recurring.transaction_amount,
        status,
        date_approved: status === "approved" ? new Date().toISOString() : null,
      };
      return id;
    }
    const first = invoice("first", new Date());
    await event("subscription_authorized_payment", first);
    assert.equal(await plan(), "pro");
    const firstSub = await checked(
      await admin.from("subscriptions").select("*").eq("id", sub.id).single(),
    );
    await event("subscription_authorized_payment", first);
    const count = await admin
      .from("payments")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", orgId);
    assert.equal(count.count, 1);
    const renewal = invoice("renewal", new Date(Date.now() + 2000));
    await event("subscription_authorized_payment", renewal);
    const renewed = await checked(
      await admin.from("subscriptions").select("*").eq("id", sub.id).single(),
    );
    assert.ok(Date.parse(renewed.paid_until) > Date.parse(firstSub.paid_until));
    provider.status = "canceled";
    provider.last_modified = new Date(Date.now() + 100).toISOString();
    await event("subscription_preapproval", provider.id);
    assert.equal(await plan(), "pro");
    const stopped = await checked(
      await admin
        .from("subscriptions")
        .select("cancel_at_period_end")
        .eq("id", sub.id)
        .single(),
    );
    assert.equal(stopped.cancel_at_period_end, true);
    await checked(
      await admin
        .from("subscriptions")
        .update({ paid_until: "2000-01-01T00:00:00.000Z" })
        .eq("id", sub.id),
    );
    await checked(
      await admin.rpc("reconcile_billing_entitlement", {
        subscription_ref: sub.id,
      }),
    );
    assert.equal(await plan(), "free");
    const business = await checked(
      await admin.rpc("begin_subscription", { org: orgId, target: "business" }),
    );
    await checked(
      await admin.rpc("prepare_billing_contract", {
        subscription_ref: business.id,
        source_plan: "qa-source-business",
        expected_amount: 4990,
        merchant: "qa-merchant",
      }),
    );
    await checked(
      await admin.rpc("claim_billing_checkout", {
        subscription_ref: business.id,
      }),
    );
    provider.id = "qa-business-" + randomUUID();
    provider.external_reference = business.id;
    provider.status = "authorized";
    provider.last_modified = new Date().toISOString();
    provider.auto_recurring.transaction_amount = 49.9;
    await event("subscription_preapproval", provider.id);
    assert.equal(await plan(), "free");
    const businessInvoice = invoice("business", new Date());
    await event("subscription_authorized_payment", businessInvoice);
    assert.equal(await plan(), "business");
    console.log(
      "Supabase real + Mercado Pago simulado: Pro e Business vinculados, autorização sem liberação, pagamento, duplicidade, renovação, cancelamento e fim do acesso pagos verificados.",
    );
  } finally {
    process.env.BILLING_WEBHOOKS_ENABLED = originalHook ?? "false";
    process.env.MERCADO_PAGO_WEBHOOK_SECRET = originalSecret ?? "";
    process.env.MERCADO_PAGO_ENVIRONMENT = originalMode ?? "production";
    const failures: unknown[] = [];
    if (orgId) {
      const result = await admin.from("organizations").delete().eq("id", orgId);
      if (result.error) failures.push(result.error);
    }
    for (const id of createdUsers) {
      const result = await admin.auth.admin.deleteUser(id);
      if (result.error) failures.push(result.error);
    }
    if (failures.length)
      throw new Error("Limpeza dos registros temporários exige verificação.");
    console.log(
      "Registros temporários removidos. Nenhuma API de criação/cobrança do Mercado Pago foi chamada.",
    );
  }
})().catch((e) => {
  console.error(e instanceof Error ? e.message : "Falha no teste.");
  process.exitCode = 1;
});
