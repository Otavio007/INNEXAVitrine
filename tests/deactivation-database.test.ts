import { test } from "node:test";
import assert from "node:assert/strict";
import { databaseFixture } from "./helpers/database";
const owner = "60000000-0000-0000-0000-000000000001",
  staff = "60000000-0000-0000-0000-000000000002";
test("PostgreSQL: desativação preserva dados, bloqueia sessões existentes e permite recuperação", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  await db.exec(
    `insert into auth.users values('${owner}'),('${staff}');set request.jwt.claim.sub='${owner}';set request.jwt.claim.role='authenticated';set role authenticated;`,
  );
  const org = (
    await db.query<{ id: string }>(
      "select public.create_organization('Empresa preservada','Loja','empresa-preservada','5519999999999') id",
    )
  ).rows[0].id;
  const shop = (await db.query<{ id: string }>("select id from public.stores"))
    .rows[0].id;
  await db.exec(
    `reset role;update public.organizations set plan_id='pro' where id='${org}';set role authenticated;`,
  );
  await db.query("select public.set_member($1,$2,$3,$4)", [
    org,
    staff,
    ["catalogue", "products"],
    [shop],
  ]);
  await db.query(
    "insert into public.products(organization_id,name) values($1,'Produto preservado')",
    [org],
  );
  await db.exec(`set request.jwt.claim.sub='${staff}';`);
  assert.equal(
    (await db.query("select * from public.products")).rows.length,
    1,
  );
  await db.exec("reset role;set request.jwt.claim.role='service_role';");
  await db.query("select public.deactivate_account($1)", [owner]);
  await assert.rejects(() =>
    db.query("update public.organizations set blocked=false where id=$1", [
      org,
    ]),
  );
  assert.equal(
    (await db.query("select * from public.products")).rows.length,
    1,
    "records preserved",
  );
  assert.equal(
    (await db.query("select * from public.organization_members")).rows.length,
    2,
    "team permissions preserved",
  );
  await db.exec(
    "set role authenticated;set request.jwt.claim.role='authenticated';",
  );
  assert.equal(
    (await db.query("select * from public.products")).rows.length,
    0,
    "staff loses access to the disabled company",
  );
  await db.exec(`set request.jwt.claim.sub='${owner}';`);
  assert.equal(
    (await db.query("select * from public.products")).rows.length,
    0,
    "existing owner JWT cannot access business records",
  );
  await db.query(
    "update public.profiles set disabled_at=null where id=auth.uid()",
  );
  await db.query("delete from public.profiles where id=auth.uid()");
  await assert.rejects(() =>
    db.query("select public.set_member($1,$2,$3,$4)", [
      org,
      staff,
      ["catalogue"],
      [shop],
    ]),
  );
  await assert.rejects(() =>
    db.query("select public.reactivate_account($1)", [owner]),
  );
  await db.exec("reset role;set request.jwt.claim.role='service_role';");
  assert.ok(
    (
      await db.query<any>(
        "select disabled_at from public.profiles where id=$1",
        [owner],
      )
    ).rows[0].disabled_at,
  );
  await db.query("select public.reactivate_account($1)", [owner]);
  await db.exec(
    `set role authenticated;set request.jwt.claim.role='authenticated';set request.jwt.claim.sub='${staff}';`,
  );
  assert.equal(
    (await db.query("select * from public.products")).rows.length,
    1,
  );
  await db.exec("reset role;set request.jwt.claim.role='service_role';");
  await db.query("select public.deactivate_account($1)", [staff]);
  await db.exec(
    "set role authenticated;set request.jwt.claim.role='authenticated';",
  );
  assert.equal(
    (await db.query("select * from public.products")).rows.length,
    0,
  );
  await assert.rejects(() =>
    db.query(
      "select public.create_organization('Outra','Outra','bloqueada-nova','5519999999999')",
    ),
  );
  await db.exec(`set request.jwt.claim.sub='${owner}';`);
  assert.equal(
    (await db.query("select * from public.products")).rows.length,
    1,
    "staff deactivation does not disable the employer",
  );
});
