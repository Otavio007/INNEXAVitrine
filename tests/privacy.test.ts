import { test } from "node:test";
import assert from "node:assert/strict";
import { databaseFixture } from "./helpers/database";
import {
  BILLING_NOTICE_VERSION,
  validateBillingAcknowledgement,
} from "../src/domain/legal";
test("renovação exige confirmação explícita da versão e preço atuais", () => {
  for (const input of [
    null,
    {},
    { accepted: false, version: BILLING_NOTICE_VERSION, price: 2990 },
    { accepted: true, version: "old", price: 2990 },
    { accepted: true, version: BILLING_NOTICE_VERSION, price: 500 },
  ])
    assert.throws(() => validateBillingAcknowledgement(input, 2990));
  assert.doesNotThrow(() =>
    validateBillingAcknowledgement(
      { accepted: true, version: BILLING_NOTICE_VERSION, price: 2990 },
      2990,
    ),
  );
});
test("retenção: prazo CPF, reexecução, recuperação e isolamento na exclusão", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  const actor = "99000000-0000-0000-0000-000000000001",
    other = "99000000-0000-0000-0000-000000000002";
  await db.exec(
    `insert into auth.users values('${actor}'),('${other}');set request.jwt.claim.sub='${actor}';set request.jwt.claim.role='authenticated';`,
  );
  const org = (
    await db.query<any>(
      "select public.create_organization('Empresa','Loja','privacy-qa','5519999999999') id",
    )
  ).rows[0].id;
  await db.exec(`set request.jwt.claim.sub='${other}'`);
  const org2 = (
    await db.query<any>(
      "select public.create_organization('Outra','Loja2','privacy-qa-2','5519999999998') id",
    )
  ).rows[0].id;
  await db.exec("set request.jwt.claim.role='service_role'");
  const shop = (
    await db.query<any>(
      "select id from public.stores where organization_id=$1",
      [org],
    )
  ).rows[0].id;
  const orders = [];
  for (const status of ["completed", "cancelled", "completed", "initiated"]) {
    const result = await db.query<any>(
      `insert into public.orders(organization_id,store_id,request_key,buyer_name,fulfillment,buyer_cpf,table_number,status) values($1,$2,gen_random_uuid(),'Cliente','dine_in','52998224725',1,$3) returning id,closed_at`,
      [org, shop, status],
    );
    orders.push(result.rows[0]);
  }
  // Simulate elapsed time without allowing clients to alter the retention clock.
  await db.exec(
    "alter table public.orders disable trigger order_privacy_clock",
  );
  for (let i = 0; i < 3; i++)
    await db.query(
      "update public.orders set closed_at=now()-make_interval(days=>$2) where id=$1",
      [orders[i].id, i === 2 ? 29 : i === 1 ? 30 : 31],
    );
  await db.exec("alter table public.orders enable trigger order_privacy_clock");
  assert.equal(
    (await db.query<any>("select public.privacy_maintenance() n")).rows[0].n,
    2,
  );
  assert.equal(
    (await db.query<any>("select public.privacy_maintenance() n")).rows[0].n,
    0,
  );
  assert.equal(
    (
      await db.query<any>(
        "select count(*)::int n from public.orders where buyer_cpf is not null",
      )
    ).rows[0].n,
    2,
  );
  await db.query(
    "update public.orders set buyer_cpf='52998224725' where id=$1",
    [orders[0].id],
  );
  assert.equal(
    (
      await db.query<any>("select buyer_cpf from public.orders where id=$1", [
        orders[0].id,
      ])
    ).rows[0].buyer_cpf,
    null,
  );
  await db.query("select public.deactivate_account($1)", [actor]);
  await assert.rejects(() =>
    db.query("select public.claim_privacy_purge($1)", [actor]),
  );
  await db.query(
    "update public.profiles set disabled_at=now()-interval '89 days' where id=$1",
    [actor],
  );
  await assert.rejects(() =>
    db.query("select public.claim_privacy_purge($1)", [actor]),
  );
  await db.query(
    "update public.profiles set disabled_at=now()-interval '91 days' where id=$1",
    [actor],
  );
  await db.query(
    "update public.organizations set deactivated_at=now()-interval '91 days' where id=$1",
    [org],
  );
  await db.query("update public.organizations set plan_id='pro' where id=$1", [
    org2,
  ]);
  // Shared employment must not delete the other company or its owner.
  await db.query(
    "insert into public.organization_members(organization_id,user_id) values($1,$2)",
    [org2, actor],
  );
  await db.query(
    "insert into public.payments(organization_id,provider_id,status,amount_cents) values($1,'privacy-paid','approved',2990)",
    [org],
  );
  await db.query("select public.claim_privacy_purge($1)", [actor]);
  await assert.rejects(() =>
    db.query("select public.reactivate_account($1)", [actor]),
  );
  await db.query("select public.erase_privacy_account($1)", [actor]);
  await db.query("select public.erase_privacy_account($1)", [actor]);
  assert.equal(
    (
      await db.query<any>(
        "select count(*)::int n from public.organizations where id=$1",
        [org],
      )
    ).rows[0].n,
    0,
  );
  assert.equal(
    (
      await db.query<any>(
        "select count(*)::int n from public.organizations where id=$1",
        [org2],
      )
    ).rows[0].n,
    1,
  );
  assert.equal(
    (
      await db.query<any>(
        "select count(*)::int n from private.privacy_financial_evidence where organization_ref=$1",
        [org],
      )
    ).rows[0].n,
    1,
  );
  await db.query("delete from auth.users where id=$1", [actor]);
  await db.query("select public.finish_privacy_purge($1)", [actor]);
  await db.exec("set role anon;set request.jwt.claim.role='anon'");
  await assert.rejects(() => db.query("select public.privacy_maintenance()"));
  await assert.rejects(() =>
    db.query("select * from public.billing_acknowledgements"),
  );
});
