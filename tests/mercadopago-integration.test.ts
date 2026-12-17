import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { databaseFixture } from "./helpers/database";
import { createBillingWebhook } from "../src/server/billing-webhook";
import {
  hostedCheckoutPayload,
  checkoutUrl,
} from "../src/server/billing-checkout";
import {
  syncSubscription,
  cancelProviderContract,
  type BillingStore,
  type Contract,
} from "../src/server/billing-sync";
import { nextMonth } from "../src/domain/billing";
import { mp } from "../src/server/mercadopago";
const owner = "92000000-0000-0000-0000-000000000001",
  other = "92000000-0000-0000-0000-000000000002";
test("Mercado Pago: checkout individual, webhooks assinados, renovação, cancelamento e recuperação sem cobrança real", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  const flags = {
    billing: process.env.BILLING_ENABLED,
    webhooks: process.env.BILLING_WEBHOOKS_ENABLED,
    secret: process.env.MERCADO_PAGO_WEBHOOK_SECRET,
  };
  process.env.BILLING_ENABLED = "false";
  process.env.BILLING_WEBHOOKS_ENABLED = "true";
  process.env.MERCADO_PAGO_WEBHOOK_SECRET = "integration-fixture-secret";
  const actualNow = Date.now;
  let clock = actualNow();
  Date.now = () => clock;
  t.after(() => {
    Date.now = actualNow;
    for (const [key, value] of Object.entries({
      BILLING_ENABLED: flags.billing,
      BILLING_WEBHOOKS_ENABLED: flags.webhooks,
      MERCADO_PAGO_WEBHOOK_SECRET: flags.secret,
    })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  await db.exec(
    "insert into auth.users values('" +
      owner +
      "'),('" +
      other +
      "');set request.jwt.claim.sub='" +
      owner +
      "';set request.jwt.claim.role='authenticated';set role authenticated;",
  );
  const org = (
    await db.query<any>(
      "select public.create_organization('Empresa QA','Loja','billing-integration','5519999999999') id",
    )
  ).rows[0].id;
  await db.exec("reset role;set request.jwt.claim.role='service_role';");
  const sub = (
    await db.query<any>("select public.begin_subscription($1,'pro') data", [
      org,
    ])
  ).rows[0].data;
  await db.query("select public.prepare_billing_contract($1,$2,$3,$4)", [
    sub.id,
    "source-pro",
    2990,
    "merchant-1",
  ]);
  await db.query("select public.claim_billing_checkout($1)", [sub.id]);
  await assert.rejects(() =>
    db.query("select public.claim_billing_checkout($1)", [sub.id]),
  );
  const payload = hostedCheckoutPayload({
    id: sub.id,
    email: "owner@example.invalid",
    name: "Pro",
    price: 2990,
    sourceId: "source-pro",
    merchant: "merchant-1",
    appUrl: "https://innexavitrine.vercel.app/",
    sourcePlan: {
      id: "source-pro",
      collector_id: "merchant-1",
      status: "active",
      auto_recurring: {
        frequency: 1,
        frequency_type: "months",
        currency_id: "BRL",
        transaction_amount: 29.9,
      },
    },
  });
  assert.equal(payload.external_reference, sub.id);
  assert.equal(payload.status, "pending");
  assert.equal(payload.back_url, "https://innexavitrine.vercel.app/dashboard");
  assert.equal("preapproval_plan_id" in payload, false);
  await assert.rejects(() => mp("/preapproval", "POST", payload));
  await assert.rejects(() =>
    mp("/preapproval/mp-pro", "PUT", {
      auto_recurring: { transaction_amount: 49.9 },
    }),
  );
  assert.throws(() =>
    checkoutUrl({ id: "mp-pro", init_point: "https://evil.example/checkout" }),
  );
  assert.equal(
    checkoutUrl({
      id: "mp-pro",
      init_point:
        "https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=mp-pro",
    }).includes("mp-pro"),
    true,
  );
  const query = async (sql: string, args: unknown[] = []) =>
    db.query<any>(sql, args);
  const store: BillingStore = {
    byId: async (id) =>
      (await query("select * from public.subscriptions where id=$1", [id]))
        .rows[0] ?? null,
    byProvider: async (id) =>
      (
        await query("select * from public.subscriptions where provider_id=$1", [
          id,
        ])
      ).rows[0] ?? null,
    state: async (s, p) => {
      await query("select public.record_billing_state($1,$2,$3,$4)", [
        s.id,
        p.id,
        p.status,
        p.last_modified,
      ]);
    },
    payment: async (s, p, i) => {
      await query(
        "select public.record_subscription_payment($1,$2,$3,$4,$5,$6)",
        [
          s.id,
          String(p.id),
          p.status,
          Math.round(p.transaction_amount * 100),
          i.cycle_end,
          p.date_approved ?? null,
        ],
      );
    },
    advance: async (s, expected, next) => {
      const result = await query(
        "update public.subscriptions set invoice_sync_offset=$1 where id=$2 and invoice_sync_offset=$3 returning id",
        [next, s.id, expected],
      );
      assert.equal(result.rows.length, 1);
    },
  };
  const provider: any = {
    id: "mp-pro",
    external_reference: sub.id,
    collector_id: "merchant-1",
    status: "pending",
    last_modified: new Date(clock).toISOString(),
    auto_recurring: {
      frequency: 1,
      frequency_type: "months",
      currency_id: "BRL",
      transaction_amount: 29.9,
    },
  };
  const invoices: any[] = [];
  const payments: Record<string, any> = {};
  let calls = 0;
  const client = async (path: string, method = "GET") => {
    assert.equal(method, "GET", "Sync must never create charges");
    calls++;
    const url = new URL(path, "https://api.mercadopago.com");
    if (url.pathname === "/preapproval/mp-pro")
      return structuredClone(provider);
    if (url.pathname === "/authorized_payments/search") {
      const list = url.searchParams.has("payment_id")
        ? invoices.filter(
            (i) => String(i.payment?.id) === url.searchParams.get("payment_id"),
          )
        : invoices;
      const offset = Number(url.searchParams.get("offset") ?? 0),
        limit = Number(url.searchParams.get("limit") ?? 100);
      return {
        paging: { total: list.length },
        results: structuredClone(list.slice(offset, offset + limit)),
      };
    }
    if (url.pathname.startsWith("/authorized_payments/"))
      return structuredClone(
        invoices.find((i) => String(i.id) === url.pathname.split("/").pop()),
      );
    if (url.pathname.startsWith("/v1/payments/"))
      return structuredClone(payments[url.pathname.split("/").pop()!]);
    throw Error("Unexpected API request " + path);
  };
  const handler = createBillingWebhook({
    queue: {
      start: async ({ event_key, resource_id, topic }) =>
        (
          await db.query<any>(
            "select public.billing_event_start($1,$2,$3) ok",
            [event_key, resource_id, topic],
          )
        ).rows[0].ok,
      finish: async (key, status) =>
        (
          await db.query<any>("select public.billing_event_finish($1,$2) ok", [
            key,
            status,
          ])
        ).rows[0].ok,
      alert: async () => {},
    },
    store: () => store,
    client,
  });
  let serial = 0;
  async function event(type: string, id: string, valid = true, repeat = false) {
    const ts = String(clock),
      requestId =
        "request-" + type + "-" + id + "-" + (repeat ? serial : ++serial);
    const signature = createHmac("sha256", "integration-fixture-secret")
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
    return handler(
      new Request(
        "https://innexavitrine.vercel.app/api/webhook?data.id=" + id,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-request-id": requestId,
            "x-signature":
              "ts=" + ts + ",v1=" + (valid ? signature : "0".repeat(64)),
          },
          body: JSON.stringify({ type, data: { id } }),
        },
      ),
    );
  }
  const orgPlan = async () =>
    (await query("select plan_id from public.organizations where id=$1", [org]))
      .rows[0].plan_id;
  assert.equal(
    (await event("subscription_preapproval", "mp-pro", false)).status,
    401,
  );
  assert.equal(calls, 0);
  assert.equal((await event("subscription_preapproval", "mp-pro")).status, 200);
  const beforeDuplicate = calls;
  assert.deepEqual(
    await (
      await event("subscription_preapproval", "mp-pro", true, true)
    ).json(),
    { ok: true, duplicate: true },
  );
  assert.equal(calls, beforeDuplicate);
  assert.equal(await orgPlan(), "free");
  provider.status = "authorized";
  clock += 1000;
  provider.last_modified = new Date(clock).toISOString();
  assert.equal((await event("subscription_preapproval", "mp-pro")).status, 200);
  assert.equal(await orgPlan(), "free", "authorized is not proof of payment");
  invoices.push({
    id: "invoice-1",
    preapproval_id: "mp-pro",
    currency_id: "BRL",
    transaction_amount: 29.9,
    debit_date: new Date(clock).toISOString(),
    payment: { id: "payment-1" },
  });
  payments["payment-1"] = {
    id: "payment-1",
    collector_id: "merchant-1",
    live_mode: true,
    currency_id: "BRL",
    transaction_amount: 29.9,
    status: "approved",
    date_approved: new Date(clock).toISOString(),
  };
  assert.equal(
    (await event("subscription_authorized_payment", "invoice-1")).status,
    200,
  );
  assert.equal(await orgPlan(), "pro");
  const firstPeriod = new Date(
    ((await store.byId(sub.id)) as any).paid_until,
  ).toISOString();
  assert.equal(
    (await event("subscription_authorized_payment", "invoice-1")).status,
    200,
  );
  assert.equal((await query("select * from public.payments")).rows.length, 1);
  assert.equal(
    new Date(((await store.byId(sub.id)) as any).paid_until).toISOString(),
    firstPeriod,
  );
  clock = Date.parse(nextMonth(new Date(clock).toISOString()));
  provider.last_modified = new Date(clock).toISOString();
  invoices.push({
    id: "invoice-2",
    preapproval_id: "mp-pro",
    currency_id: "BRL",
    transaction_amount: 29.9,
    debit_date: new Date(clock).toISOString(),
    payment: { id: "payment-2" },
  });
  payments["payment-2"] = {
    ...payments["payment-1"],
    id: "payment-2",
    date_approved: new Date(clock).toISOString(),
  };
  assert.equal((await event("payment", "payment-2")).status, 200);
  assert.ok(
    Date.parse(((await store.byId(sub.id)) as any).paid_until) >
      Date.parse(firstPeriod),
  );
  // Missed notification: reconciliation discovers an unrecorded invoice and persists its cursor.
  clock += 1000;
  invoices.push({
    id: "invoice-3",
    preapproval_id: "mp-pro",
    currency_id: "BRL",
    transaction_amount: 29.9,
    debit_date: new Date(clock).toISOString(),
    payment: { id: "payment-3" },
  });
  payments["payment-3"] = {
    ...payments["payment-2"],
    id: "payment-3",
    date_approved: new Date(clock).toISOString(),
  };
  let complete = false;
  for (let n = 0; n < 3; n++) {
    const result = await syncSubscription("mp-pro", store, client);
    complete = result.complete;
  }
  assert.equal(complete, true);
  assert.equal((await query("select * from public.payments")).rows.length, 3);
  for (const mutation of [
    { collector_id: "other-merchant" },
    { live_mode: false },
    { currency_id: "USD" },
    { transaction_amount: 1 },
  ]) {
    const previous = payments["payment-3"];
    payments["payment-3"] = { ...previous, ...mutation };
    assert.equal(
      (await event("subscription_authorized_payment", "invoice-3")).status,
      500,
    );
    payments["payment-3"] = previous;
  }
  const originalReference = provider.external_reference;
  provider.external_reference = "92000000-0000-0000-0000-000000009999";
  assert.equal((await event("subscription_preapproval", "mp-pro")).status, 500);
  provider.external_reference = originalReference;
  clock += 1000;
  provider.status = "paused";
  provider.last_modified = new Date(clock).toISOString();
  assert.equal((await event("subscription_preapproval", "mp-pro")).status, 200);
  assert.equal(((await store.byId(sub.id)) as any).cancel_at_period_end, true);
  assert.equal(await orgPlan(), "pro");
  clock += 1000;
  provider.status = "authorized";
  provider.last_modified = new Date(clock).toISOString();
  assert.equal((await event("subscription_preapproval", "mp-pro")).status, 200);
  assert.equal(((await store.byId(sub.id)) as any).cancel_at_period_end, false);
  let cancellations = 0;
  const cancellationClient = async (
    path: string,
    method = "GET",
    payload?: unknown,
  ) => {
    if (method === "PUT") {
      assert.deepEqual(payload, { status: "cancelled" });
      cancellations++;
      clock += 1000;
      provider.status = "canceled";
      provider.last_modified = new Date(clock).toISOString();
      return structuredClone(provider);
    }
    return client(path, method);
  };
  await cancelProviderContract("mp-pro", store, cancellationClient);
  await cancelProviderContract("mp-pro", store, cancellationClient);
  assert.equal(cancellations, 1);
  clock += 1000;
  provider.status = "canceled";
  provider.last_modified = new Date(clock).toISOString();
  assert.equal((await event("subscription_preapproval", "mp-pro")).status, 200);
  const canceled: any = await store.byId(sub.id);
  assert.equal(canceled.cancel_at_period_end, true);
  assert.equal(await orgPlan(), "pro");
  await query("select public.record_billing_state($1,$2,$3,$4)", [
    sub.id,
    "mp-pro",
    "authorized",
    new Date(clock - 10000).toISOString(),
  ]);
  assert.equal(((await store.byId(sub.id)) as any).provider_status, "canceled");
  await query(
    "update public.subscriptions set paid_until=now()-interval '1 second' where id=$1",
    [sub.id],
  );
  await query("select public.reconcile_billing_entitlement($1)", [sub.id]);
  assert.equal(await orgPlan(), "free");
  // Involuntary failure gets seven days; no duplicate debit is made by reconciliation.
  await query(
    "update public.subscriptions set status='active',cancel_at_period_end=false,provider_status='authorized',paid_until=now()-interval '1 day' where id=$1",
    [sub.id],
  );
  await query("update public.organizations set plan_id='pro' where id=$1", [
    org,
  ]);
  provider.status = "authorized";
  clock += 1000;
  provider.last_modified = new Date(clock).toISOString();
  invoices.push({
    id: "invoice-4",
    preapproval_id: "mp-pro",
    currency_id: "BRL",
    transaction_amount: 29.9,
    debit_date: new Date(clock).toISOString(),
    payment: { id: "payment-4" },
  });
  payments["payment-4"] = {
    ...payments["payment-3"],
    id: "payment-4",
    status: "rejected",
    date_approved: null,
  };
  assert.equal(
    (await event("subscription_authorized_payment", "invoice-4")).status,
    200,
  );
  await query("select public.reconcile_billing_entitlement($1)", [sub.id]);
  assert.equal(((await store.byId(sub.id)) as any).status, "past_due");
  assert.equal(await orgPlan(), "pro");
  await query(
    "update public.subscriptions set paid_until=now()-interval '8 days' where id=$1",
    [sub.id],
  );
  await query("select public.reconcile_billing_entitlement($1)", [sub.id]);
  assert.equal(await orgPlan(), "free");
  // A payment cannot be reassigned to another company's subscription, even if status is identical.
  await db.exec(
    "set request.jwt.claim.sub='" +
      other +
      "';set request.jwt.claim.role='authenticated';set role authenticated;",
  );
  const otherOrg = (
    await query(
      "select public.create_organization('Outra','Outra','billing-other','5519999999999') id",
    )
  ).rows[0].id;
  await db.exec("reset role;set request.jwt.claim.role='service_role';");
  const otherSub = (
    await query("select public.begin_subscription($1,'pro') data", [otherOrg])
  ).rows[0].data;
  await assert.rejects(() =>
    query(
      "select public.record_subscription_payment($1,'payment-1','approved',2990,now()+interval '1 month',now())",
      [otherSub.id],
    ),
  );
  await query(
    "update public.payments set status='refunded' where provider_id='payment-1'",
  );
  await query(
    "select public.record_subscription_payment($1,'payment-1','approved',2990,now()+interval '1 month',now())",
    [sub.id],
  );
  assert.equal(
    (
      await query(
        "select status from public.payments where provider_id='payment-1'",
      )
    ).rows[0].status,
    "refunded",
  );
  process.env.BILLING_WEBHOOKS_ENABLED = "false";
  const before = calls;
  assert.equal((await event("subscription_preapproval", "mp-pro")).status, 503);
  assert.equal(calls, before);
});
