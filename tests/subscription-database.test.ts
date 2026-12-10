import { test } from "node:test";
import assert from "node:assert/strict";
import { databaseFixture } from "./helpers/database";
const owner = "50000000-0000-0000-0000-000000000001";
test("PostgreSQL: mudanças de plano respeitam o ciclo e pagamentos antigos não substituem contrato novo", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  await db.exec(
    `insert into auth.users values('${owner}');set request.jwt.claim.sub='${owner}';set request.jwt.claim.role='authenticated';set role authenticated;`,
  );
  const org = (
    await db.query<{ id: string }>(
      "select public.create_organization('QA assinatura','Loja','assinatura-teste','5519999999999') id",
    )
  ).rows[0].id;
  await db.exec("reset role;set request.jwt.claim.role='service_role';");
  const sub = (
    await db.query<{ data: any }>(
      "select public.begin_subscription($1,'pro') data",
      [org],
    )
  ).rows[0].data;
  await assert.rejects(() =>
    db.query("select public.begin_subscription($1,'business')", [org]),
  );
  await db.query(
    "select public.record_subscription_payment($1,'payment-1','approved',2990,now()+interval '1 month',now())",
    [sub.id],
  );
  assert.equal(
    (
      await db.query<any>(
        "select plan_id from public.organizations where id=$1",
        [org],
      )
    ).rows[0].plan_id,
    "pro",
  );
  await db.query("select public.record_plan_change($1,'business',true)", [org]);
  assert.equal(
    (
      await db.query<any>(
        "select plan_id from public.organizations where id=$1",
        [org],
      )
    ).rows[0].plan_id,
    "business",
  );
  await db.query("select public.record_plan_change($1,'pro',false)", [org]);
  await db.query(
    "update public.subscriptions set paid_until=now()-interval '1 day' where id=$1",
    [sub.id],
  );
  await db.query("select public.reconcile_entitlements()");
  assert.equal(
    (
      await db.query<any>(
        "select plan_id from public.organizations where id=$1",
        [org],
      )
    ).rows[0].plan_id,
    "pro",
    "reduction applies at period end during grace",
  );
  await db.query(
    "update public.subscriptions set paid_until=now()-interval '8 days' where id=$1",
    [sub.id],
  );
  await db.query("select public.reconcile_entitlements()");
  assert.equal(
    (
      await db.query<any>(
        "select plan_id from public.organizations where id=$1",
        [org],
      )
    ).rows[0].plan_id,
    "free",
  );
  await db.query(
    "update public.subscriptions set cancel_at_period_end=true where id=$1",
    [sub.id],
  );
  const newer = (
    await db.query<{ data: any }>(
      "select public.begin_subscription($1,'business') data",
      [org],
    )
  ).rows[0].data;
  await db.query(
    "select public.record_subscription_payment($1,'payment-2','approved',4990,now()+interval '1 month',now())",
    [newer.id],
  );
  await db.query(
    "select public.record_subscription_payment($1,'old-payment-late','approved',2990,now()+interval '2 months',now())",
    [sub.id],
  );
  assert.equal(
    (
      await db.query<any>(
        "select plan_id from public.organizations where id=$1",
        [org],
      )
    ).rows[0].plan_id,
    "business",
  );
  await db.query(
    "update public.subscriptions set cancel_at_period_end=true,paid_until=now()-interval '1 second' where id=$1",
    [newer.id],
  );
  await db.query("select public.reconcile_entitlements()");
  assert.equal(
    (
      await db.query<any>(
        "select plan_id from public.organizations where id=$1",
        [org],
      )
    ).rows[0].plan_id,
    "free",
    "voluntary cancellation has no additional grace",
  );
  // Cascade removal must not fail because audit rows refer to the deleted parent.
  await db.query("delete from public.organizations where id=$1", [org]);
  assert.equal((await db.query("select * from public.stores")).rows.length, 0);
});
