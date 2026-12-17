import { test } from "node:test";
import assert from "node:assert/strict";
import { databaseFixture } from "./helpers/database";
import { runEvent } from "../src/server/billing-webhook";
test("Clientes por empresa, loja, plano, cancelamento e retenção", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  const row = async (sql: string, args: any[] = []) =>
    (await db.query<any>(sql, args)).rows[0];
  const owner = "71000000-0000-0000-0000-000000000001",
    staff = "71000000-0000-0000-0000-000000000002";
  await db.exec(
    `insert into auth.users values('${owner}'),('${staff}');set request.jwt.claim.sub='${owner}';set request.jwt.claim.role='authenticated';`,
  );
  const org = (
    await row(
      "select public.create_organization('Teste','Teste','teste-um','5519999999999','retail') id",
    )
  ).id;
  const shop = (await row("select id from public.stores")).id;
  await db.query(
    "update public.organizations set plan_id='business' where id=$1",
    [org],
  );
  const second = (
    await row(
      "insert into public.stores(organization_id,name,slug,whatsapp) values($1,'Segunda','segunda','5519999999999') returning id",
      [org],
    )
  ).id;
  const add = async (s: string, n: string, v: number, status: string) =>
    row(
      "insert into public.orders(organization_id,store_id,request_key,buyer_phone,buyer_name,subtotal_cents,status,fulfillment,address,buyer_note) values($1,$2,gen_random_uuid(),'5519998887777',$3,$4,$5,'pickup','Rua','Nota') returning id",
      [org, s, n, v, status],
    );
  await add(shop, "Ana", 6000, "confirmed");
  await add(second, "Bia", 10000, "completed");
  await add(second, "Carla", 4000, "cancelled");
  const list = async (id?: string) =>
    (await row("select public.customer_list($1,$2) r", [org, id ?? null])).r;
  const [c] = await list();
  assert.equal(c.display_name, "Ana");
  assert.equal(c.total, 16000);
  assert.equal(c.purchases, 2);
  assert.equal((await list(c.cid))[0].history.length, 3);
  await db.query("select public.customer_action($1,$2,'rename','Cliente A')", [
    org,
    c.cid,
  ]);
  await db.query(
    "select public.set_member($1,$2,array['customers'],array[$3::uuid])",
    [org, staff, shop],
  );
  await db.exec(`set request.jwt.claim.sub='${staff}';set role authenticated`);
  const [restricted] = await list(c.cid);
  assert.equal(restricted.total, 6000);
  assert.equal(restricted.history, null);
  await db.exec(
    `reset role;set request.jwt.claim.sub='${owner}';set request.jwt.claim.role='service_role'; update public.orders set created_at=now()-interval '13 months'; update private.customers set last_request=now()-interval '13 months';update public.organizations set plan_id='free';select public.privacy_maintenance();`,
  );
  assert.equal((await list()).length, 0);
  await db.exec(
    "update public.organizations set plan_id='pro';select public.privacy_maintenance()",
  );
  await db.exec(
    "update public.organizations set created_at=now()-interval '13 months'",
  );
  const reminder = async () =>
    (await row("select public.customer_reminders($1) r", [org])).r;
  assert.equal((await reminder()).names, true);
  await db.query("select public.customer_action($1,null,'names')", [org]);
  assert.equal((await reminder()).names, false);
  const [paid] = await list();
  assert.equal(paid.display_name, "Cliente A");
  assert.ok(paid.review_at);
  await db.exec(
    "update private.customers set review_at=now()-interval '31 days';select public.privacy_maintenance();update public.organizations set plan_id='free';update public.organizations set plan_id='business'",
  );
  assert.equal((await list()).length, 0);
  assert.equal(
    (
      await row(
        "select count(*) n from public.orders where buyer_phone is null and address='' and buyer_name='Ana'",
      )
    ).n,
    1,
  );
});
test("Fila de eventos, duplicidade, recuperação e alerta único", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  const first = async (sql: string, args: any[] = []) =>
    (await db.query<any>(sql, args)).rows[0];
  const start = async (key: string) =>
    (
      await first(
        "select public.billing_event_start($1,'123','subscription_preapproval') ok",
        [key],
      )
    ).ok;
  let alerts = 0;
  const queue = {
    start: async () => true,
    finish: async (key: string, status: string) =>
      (
        await first("select public.billing_event_finish($1,$2) ok", [
          key,
          status,
        ])
      ).ok,
    alert: async () => {
      alerts++;
    },
  };
  assert.equal(await start("e"), true);
  assert.equal(await start("e"), false);
  const job = {
    event_key: "e",
    resource_id: "123",
    topic: "subscription_preapproval",
  };
  for (const delay of [1, 5, 15, 0]) {
    await assert.rejects(
      runEvent(job, queue, {} as any, async () => {
        throw Error("simulação");
      }),
    );
    if (delay) {
      assert.equal(alerts, 0);
      assert.equal(
        (
          await first(
            "select extract(epoch from next_at-failed_at)::int n from private.webhook_events",
          )
        ).n,
        delay * 60,
      );
      await db.exec("update private.webhook_events set next_at=now()");
      assert.equal(
        (await first("select * from public.billing_event_due()")).event_key,
        "e",
      );
    }
  }
  assert.equal(alerts, 1);
  assert.equal(
    await first("select * from public.billing_event_due()"),
    undefined,
  );
  await start("ok");
  await queue.finish("ok", "failed");
  await queue.finish("ok", "success");
  assert.equal(
    (await first("select next_at from private.webhook_events where id='ok'"))
      .next_at,
    null,
  );
});
