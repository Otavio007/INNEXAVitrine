import test from "node:test";
import assert from "node:assert/strict";
import {
  cancelProviderContract,
  type BillingStore,
  type Contract,
} from "../src/server/billing-sync";
import { mp, MercadoPagoError } from "../src/server/mercadopago";

test("cancelamento usa cancelled, aceita ambas as respostas e só tenta alternativa por status inválido", async () => {
  for (const scenario of [
    "production",
    "alternate",
    "network",
    "unrelated",
  ] as const) {
    const sub: Contract = {
      id: "92000000-0000-0000-0000-000000000001",
      provider_id: "qa",
      plan_id: "pro",
      next_price_cents: 500,
      billing_amount_cents: 500,
      source_plan_id: null,
      merchant_id: "merchant",
    };
    const provider = {
      id: "qa",
      external_reference: sub.id,
      collector_id: "merchant",
      status: "authorized",
      last_modified: new Date().toISOString(),
      auto_recurring: {
        currency_id: "BRL",
        frequency: 1,
        frequency_type: "months",
        transaction_amount: 5,
      },
    };
    const statuses: string[] = [];
    const store: BillingStore = {
      byProvider: async () => sub,
      byId: async () => sub,
      state: async () => {},
      payment: async () => {},
      advance: async () => {},
    };
    const client = async (_path: string, method = "GET", payload?: any) => {
      if (method === "PUT") {
        statuses.push(payload.status);
        if (scenario === "network") throw new Error("timeout");
        if (scenario === "unrelated") throw new MercadoPagoError(400);
        if (scenario === "alternate" && payload.status === "cancelled")
          throw new MercadoPagoError(400, true);
        provider.status = scenario === "alternate" ? "canceled" : "cancelled";
      }
      return structuredClone(provider);
    };
    if (scenario === "network" || scenario === "unrelated") {
      await assert.rejects(cancelProviderContract("qa", store, client));
      assert.deepEqual(statuses, ["cancelled"]);
    } else {
      await cancelProviderContract("qa", store, client);
      await cancelProviderContract("qa", store, client);
      assert.deepEqual(
        statuses,
        scenario === "alternate" ? ["cancelled", "canceled"] : ["cancelled"],
      );
    }
  }
});

test("cliente MP permite somente cancelamento com cobrança desativada e identifica erro de grafia sem expor resposta", async () => {
  const originalFetch = globalThis.fetch;
  const oldEnabled = process.env.BILLING_ENABLED;
  const oldToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;
  try {
    process.env.BILLING_ENABLED = "false";
    process.env.MERCADO_PAGO_ACCESS_TOKEN = "test-only-token";
    let requests = 0;
    globalThis.fetch = async (_input, init) => {
      requests++;
      const payload = JSON.parse(String(init?.body));
      assert.equal(payload.status, "cancelled");
      return Response.json(
        {
          message: "Invalid preapproval status param: cancelled",
          private_detail: "must-not-leak",
        },
        { status: 400 },
      );
    };
    await assert.rejects(
      mp("/preapproval/qa", "PUT", { status: "cancelled" }),
      (error: any) =>
        error instanceof MercadoPagoError &&
        error.invalidCancellationStatus &&
        !error.message.includes("must-not-leak"),
    );
    await assert.rejects(
      mp("/preapproval/qa", "PUT", { status: "authorized" }),
      /desativadas/,
    );
    await assert.rejects(
      mp("/preapproval/qa", "PUT", {
        status: "cancelled",
        auto_recurring: { transaction_amount: 5 },
      }),
      /desativadas/,
    );
    assert.equal(requests, 1);
  } finally {
    globalThis.fetch = originalFetch;
    if (oldEnabled === undefined) delete process.env.BILLING_ENABLED;
    else process.env.BILLING_ENABLED = oldEnabled;
    if (oldToken === undefined) delete process.env.MERCADO_PAGO_ACCESS_TOKEN;
    else process.env.MERCADO_PAGO_ACCESS_TOKEN = oldToken;
  }
});
