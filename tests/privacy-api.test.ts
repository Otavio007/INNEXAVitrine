import { test } from "node:test";
import assert from "node:assert/strict";
import { POST as billing } from "../src/app/api/billing+api";
import { POST as maintenance } from "../src/app/api/privacy-maintenance+api";
import { BILLING_NOTICE_VERSION } from "../src/domain/legal";
test("API de contratação rejeita aceite ausente/preço adulterado antes de qualquer chamada ao provedor", async (t) => {
  const vars = {
    SUPABASE_URL: "https://fixture.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "secret-fixture",
    EXPO_PUBLIC_SUPABASE_ANON_KEY: "publishable-fixture",
    APP_URL: "https://app.invalid",
    BILLING_ENABLED: "true",
    BILLING_WEBHOOKS_ENABLED: "true",
    BILLING_RECONCILIATION_ENABLED: "true",
    MERCADO_PAGO_ACCESS_TOKEN: "fixture-token",
    MERCADO_PAGO_WEBHOOK_SECRET: "fixture-webhook",
    ENTITLEMENTS_CRON_SECRET: "x".repeat(32),
    MERCADO_PAGO_ENVIRONMENT: "production",
  };
  const previous = Object.fromEntries(
    Object.keys(vars).map((k) => [k, process.env[k]]),
  );
  Object.assign(process.env, vars);
  const original = globalThis.fetch;
  let pending = false;
  let providerCalls = 0,
    recorded = 0;
  globalThis.fetch = async (input: any, options: any) => {
    const url = new URL(
      typeof input === "string" ? input : (input.url ?? input.toString()),
    );
    let value: any = null;
    if (url.hostname !== "fixture.invalid") {
      providerCalls++;
      throw new Error("Rede real proibida no teste");
    }
    const table = url.pathname.split("/").pop();
    if (table === "user")
      value = { id: "owner", email: "owner@example.invalid" };
    if (table === "profiles") value = { disabled_at: null };
    if (table === "organizations")
      value = { id: "org", owner_id: "owner", plan_id: "free", blocked: false };
    if (table === "can_access") value = true;
    if (table === "subscriptions")
      value = pending
        ? {
            provider_id: "old",
            status: "pending",
            plan_id: "pro",
            cancel_at_period_end: false,
            billing_amount_cents: 500,
            next_price_cents: 500,
          }
        : null;
    if (table === "plans")
      value = { id: "pro", name: "Pro", price_cents: 2990 };
    if (table === "billing_acknowledgements") {
      recorded++;
      value = null;
    }
    return new Response(JSON.stringify(value), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };
  t.after(() => {
    globalThis.fetch = original;
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
  for (const acknowledgement of [
    undefined,
    { accepted: false, version: BILLING_NOTICE_VERSION, price: 2990 },
    { accepted: true, version: BILLING_NOTICE_VERSION, price: 500 },
  ]) {
    const response = await billing(
      new Request("https://app.invalid/api/billing", {
        method: "POST",
        headers: {
          authorization: "Bearer fixture",
          origin: "https://app.invalid",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          organizationId: "org",
          action: "change",
          plan: "pro",
          acknowledgement,
        }),
      }),
    );
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, /Confirme o valor/);
  }
  assert.equal(providerCalls, 0);
  assert.equal(recorded, 0);
  // Valid evidence must be persisted before provider access (the fake provider deliberately rejects).
  await billing(
    new Request("https://app.invalid/api/billing", {
      method: "POST",
      headers: {
        authorization: "Bearer fixture",
        origin: "https://app.invalid",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        organizationId: "org",
        action: "change",
        plan: "pro",
        acknowledgement: {
          accepted: true,
          version: BILLING_NOTICE_VERSION,
          price: 2990,
        },
      }),
    }),
  );
  assert.equal(recorded, 1);
  assert.equal(providerCalls, 1);
  pending = true;
  const stale = await billing(
    new Request("https://app.invalid/api/billing", {
      method: "POST",
      headers: {
        authorization: "Bearer fixture",
        origin: "https://app.invalid",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        organizationId: "org",
        action: "change",
        plan: "pro",
        acknowledgement: {
          accepted: true,
          version: BILLING_NOTICE_VERSION,
          price: 2990,
        },
      }),
    }),
  );
  assert.equal(stale.status, 400);
  assert.match((await stale.json()).error, /preço anterior/);
  assert.equal(providerCalls, 1);
  assert.equal(recorded, 1);
});
test("endpoint de retenção não executa sem segredo ou com recurso desativado", async (t) => {
  const before = process.env.ENTITLEMENTS_CRON_SECRET,
    flag = process.env.PRIVACY_RETENTION_ENABLED;
  process.env.ENTITLEMENTS_CRON_SECRET = "x".repeat(32);
  process.env.PRIVACY_RETENTION_ENABLED = "false";
  t.after(() => {
    if (before === undefined) delete process.env.ENTITLEMENTS_CRON_SECRET;
    else process.env.ENTITLEMENTS_CRON_SECRET = before;
    if (flag === undefined) delete process.env.PRIVACY_RETENTION_ENABLED;
    else process.env.PRIVACY_RETENTION_ENABLED = flag;
  });
  assert.equal(
    (
      await maintenance(
        new Request("https://app.invalid/api/privacy-maintenance", {
          method: "POST",
        }),
      )
    ).status,
    401,
  );
  assert.equal(
    (
      await maintenance(
        new Request("https://app.invalid/api/privacy-maintenance", {
          method: "POST",
          headers: { authorization: "Bearer " + "x".repeat(32) },
        }),
      )
    ).status,
    503,
  );
});
