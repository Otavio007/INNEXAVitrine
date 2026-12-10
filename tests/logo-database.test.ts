import { test } from "node:test";
import assert from "node:assert/strict";
import { databaseFixture } from "./helpers/database";
test("PostgreSQL: logo independente dos banners, plano e quota compartilhada", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  const owner = "80000000-0000-0000-0000-000000000001";
  await db.exec(
    `insert into auth.users values('${owner}');set request.jwt.claim.sub='${owner}';set request.jwt.claim.role='authenticated';set role authenticated;`,
  );
  const org = (
    await db.query<{ id: string }>(
      "select public.create_organization('Logo','Minha loja','loja-logo','5519999999999') id",
    )
  ).rows[0].id;
  const shop = (await db.query<{ id: string }>("select id from public.stores"))
    .rows[0].id;
  await db.query("select public.save_store($1,$2)", [
    shop,
    {
      organization_id: org,
      name: "Minha loja",
      slug: "loja-logo",
      whatsapp: "5519999999999",
      published: true,
    },
  ]);
  await db.exec("reset role");
  await db.query(
    "insert into public.store_banners(organization_id,store_id,kind,path,bytes) values($1,$2,'logo','qa/logo.png',80)",
    [org, shop],
  );
  await db.query(
    "update public.stores set logo_url='qa/logo.png' where id=$1",
    [shop],
  );
  let result = (
    await db.query<{ data: any }>(
      "select public.public_store('loja-logo') data",
    )
  ).rows[0].data;
  assert.equal(result.logo, "qa/logo.png");
  await db.query("update public.organizations set plan_id='pro' where id=$1", [
    org,
  ]);
  await db.exec("set role authenticated");
  await db.query("select public.save_store($1,$2)", [
    shop,
    { organization_id: org, appearance_only: true, banner_order: [] },
  ]);
  result = (
    await db.query<{ data: any }>(
      "select public.public_store('loja-logo') data",
    )
  ).rows[0].data;
  assert.deepEqual(result.banners, []);
  assert.equal(result.logo, "qa/logo.png");
  await db.exec(
    "reset role;update public.plans set storage_bytes=100 where id='pro';",
  );
  await assert.rejects(
    () =>
      db.query(
        "insert into public.store_banners(organization_id,store_id,kind,path,bytes) values($1,$2,'logo','qa/extra.png',30)",
        [org, shop],
      ),
    "Logo counts against shared storage quota",
  );
});
