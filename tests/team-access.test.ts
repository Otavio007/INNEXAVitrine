import { test } from "node:test";
import assert from "node:assert/strict";
import { databaseFixture } from "./helpers/database";
const owner = "70000000-0000-0000-0000-000000000001",
  staff = "70000000-0000-0000-0000-000000000002";
test("Equipe: inativar bloqueia sessão existente sem apagar permissões; reativação respeita limite", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  await db.exec(
    "insert into auth.users values('" +
      owner +
      "'),('" +
      staff +
      "');set request.jwt.claim.sub='" +
      owner +
      "';set request.jwt.claim.role='authenticated';set role authenticated;",
  );
  const org = (
    await db.query<any>(
      "select public.create_organization('Empresa','Loja','equipe-teste','5519999999999') id",
    )
  ).rows[0].id;
  const shop = (await db.query<any>("select id from public.stores")).rows[0].id;
  await db.exec(
    "reset role;update public.organizations set plan_id='pro';set role authenticated;",
  );
  await db.query("select public.set_member($1,$2,$3,$4)", [
    org,
    staff,
    ["products"],
    [shop],
  ]);
  await db.exec("set request.jwt.claim.sub='" + staff + "';");
  assert.equal((await db.query("select * from public.stores")).rows.length, 1);
  await assert.rejects(() =>
    db.query("select public.set_member_active($1,$2,false)", [org, owner]),
  );
  await db.exec("set request.jwt.claim.sub='" + owner + "';");
  await assert.rejects(() =>
    db.query("select public.set_member_active($1,$2,false)", [org, owner]),
  );
  await db.query("select public.set_member_active($1,$2,false)", [org, staff]);
  const member = (
    await db.query<any>(
      "select * from public.organization_members where user_id=$1",
      [staff],
    )
  ).rows[0];
  assert.equal(member.active, false);
  assert.deepEqual(member.permissions, ["products"]);
  assert.deepEqual(member.store_ids, [shop]);
  await db.exec("set request.jwt.claim.sub='" + staff + "';");
  assert.equal((await db.query("select * from public.stores")).rows.length, 0);
  assert.equal(
    (await db.query("select * from public.organization_members")).rows.length,
    0,
  );
  await db.exec(
    "set request.jwt.claim.sub='" +
      owner +
      "';reset role;update public.organizations set plan_id='free';set role authenticated;",
  );
  await assert.rejects(() =>
    db.query("select public.set_member_active($1,$2,true)", [org, staff]),
  );
  await db.exec(
    "reset role;update public.organizations set plan_id='pro';set role authenticated;",
  );
  await db.query("select public.set_member_active($1,$2,true)", [org, staff]);
  await db.exec("set request.jwt.claim.sub='" + staff + "';");
  assert.equal((await db.query("select * from public.stores")).rows.length, 1);
});
