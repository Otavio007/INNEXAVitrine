import { test } from "node:test";
import assert from "node:assert/strict";
import { databaseFixture } from "./helpers/database";
const admin = "40000000-0000-0000-0000-000000000001";
test("PostgreSQL: somente administrador altera planos; público vê só planos ativos", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  await db.exec(
    `insert into auth.users values('${admin}');set request.jwt.claim.sub='${admin}';set request.jwt.claim.role='authenticated';set role authenticated;`,
  );
  const plan = (
    await db.query<any>("select * from public.plans where id='pro'")
  ).rows[0];
  const change = {
    ...plan,
    price_cents: 3590,
    features: [{ feature: "advanced_reports", enabled: true }],
  };
  await assert.rejects(() =>
    db.query("select public.save_platform_plan('pro',$1)", [change]),
  );
  await db.exec(
    `reset role;insert into private.platform_admins values('${admin}');set role authenticated;`,
  );
  await db.query("select public.save_platform_plan('pro',$1)", [change]);
  assert.equal(
    (await db.query<any>("select price_cents from public.plans where id='pro'"))
      .rows[0].price_cents,
    3590,
  );
  assert.equal(
    (
      await db.query<any>(
        "select enabled from public.plan_features where plan_id='pro' and feature='advanced_reports'",
      )
    ).rows[0].enabled,
    true,
  );
  await db.query("select public.save_platform_plan('pro',$1)", [
    { ...change, active: false },
  ]);
  await db.exec("reset role;set role anon;");
  assert.equal((await db.query("select * from public.plans")).rows.length, 2);
  await assert.rejects(() =>
    db.query("select public.save_platform_plan('pro',$1)", [change]),
  );
});
