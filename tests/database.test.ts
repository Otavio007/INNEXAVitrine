import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const owner = "10000000-0000-0000-0000-000000000001",
  other = "10000000-0000-0000-0000-000000000002";
test("PostgreSQL: recriação, isolamento, solicitações e estoque transacional", async () => {
  const db = new PGlite();
  await db.exec(
    `create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; create function auth.role() returns text language sql as $$ select current_setting('request.jwt.claim.role',true) $$; create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]); create table storage.objects(id uuid primary key,name text,bucket_id text); alter table storage.objects enable row level security; create function storage.foldername(text) returns text[] language sql as $$ select string_to_array($1,'/') $$; grant usage on schema public,auth to anon,authenticated,service_role; grant execute on all functions in schema auth to anon,authenticated,service_role;`,
  );
  const dir = new URL("../supabase/migrations/", import.meta.url);
  for (const name of (await readdir(dir))
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    const sql = (await readFile(new URL(name, dir), "utf8")).replace(
      "create extension if not exists pgcrypto;",
      "",
    );
    try {
      await db.exec(sql);
    } catch (e) {
      throw new Error(`Migration ${name}: ${(e as Error).message}`);
    }
  }
  await db.exec(
    `grant select,insert,update,delete on all tables in schema public to authenticated,service_role; grant select on public.plans,public.plan_features to anon; insert into auth.users values('${owner}'),('${other}'); set request.jwt.claim.sub='${owner}'; set request.jwt.claim.role='authenticated'; set role authenticated;`,
  );
  const org = (
    await db.query<{ id: string }>(
      `select public.create_organization('Minha empresa','Minha loja','teste-loja','5519999999999') id`,
    )
  ).rows[0].id;
  const shop = (await db.query<{ id: string }>("select id from public.stores"))
    .rows[0].id;
  await db.query(`select public.save_store($1,$2)`, [
    shop,
    {
      organization_id: org,
      name: "Minha loja",
      slug: "teste-loja",
      whatsapp: "5519999999999",
      published: true,
    },
  ]);
  const product = (
    await db.query<{ id: string }>(
      `select public.save_catalogue_product($1,$2,null,$3) id`,
      [
        org,
        shop,
        {
          name: "Café",
          description: "",
          category: "Bebidas",
          sku: "CAFE",
          unit: "un",
          minimum_quantity: 1,
          price_cents: 1500,
          stock_mode: "untracked",
          variants: [],
          groups: [],
          tiers: [],
        },
      ],
    )
  ).rows[0].id;
  await db.exec(
    `reset role; update public.organizations set plan_id='pro' where id='${org}'; set role authenticated;`,
  );
  await db.query(`select public.save_store_product($1,$2,$3)`, [
    shop,
    product,
    { price_cents: 1500, stock_mode: "block" },
  ]);
  const sp = (
    await db.query<{ id: string }>("select id from public.store_products")
  ).rows[0].id;
  await db.query(`select public.adjust_stock($1,null,1,'Entrada inicial')`, [
    sp,
  ]);
  // Another authenticated user cannot inspect or mutate this tenant.
  await db.exec(`set request.jwt.claim.sub='${other}';`);
  assert.equal(
    (await db.query("select * from public.products")).rows.length,
    0,
  );
  await assert.rejects(() =>
    db.query(`select public.adjust_stock($1,null,10,'Ataque')`, [sp]),
  );
  await db.exec(
    `set request.jwt.claim.sub='${owner}'; reset role; set request.jwt.claim.role='service_role';`,
  );
  const buyer = { name: "Cliente", fulfillment: "pickup" };
  const lines = [{ productId: product, quantity: 1, addonIds: [] }];
  const key = "20000000-0000-0000-0000-000000000001";
  const a = (
    await db.query<{ data: { id: string } }>(
      "select public.create_request($1,$2,$3,$4) data",
      [shop, key, buyer, lines],
    )
  ).rows[0].data;
  const again = (
    await db.query<{ data: { id: string } }>(
      "select public.create_request($1,$2,$3,$4) data",
      [shop, key, buyer, lines],
    )
  ).rows[0].data;
  assert.equal(a.id, again.id);
  assert.equal(
    (
      await db.query<{ stock: number }>(
        "select stock from public.store_products",
      )
    ).rows[0].stock,
    1,
    "request must not reserve or decrement",
  );
  const b = (
    await db.query<{ data: { id: string } }>(
      "select public.create_request($1,$2,$3,$4) data",
      [shop, "20000000-0000-0000-0000-000000000002", buyer, lines],
    )
  ).rows[0].data;
  await db.exec(
    `set role authenticated; set request.jwt.claim.role='authenticated';`,
  );
  for (const o of [a, b])
    await db.query("select public.change_order($1,'received')", [o.id]);
  await db.query("select public.change_order($1,'confirmed')", [a.id]);
  await db.query("select public.change_order($1,'confirmed')", [a.id]);
  await assert.rejects(() =>
    db.query("select public.change_order($1,'confirmed')", [b.id]),
  );
  assert.equal(
    (
      await db.query<{ stock: number }>(
        "select stock from public.store_products",
      )
    ).rows[0].stock,
    0,
  );
  await assert.rejects(() =>
    db.query("select public.edit_confirmed_order($1,3,$2)", [
      a.id,
      [{ productId: product, quantity: 2, addonIds: [] }],
    ]),
  );
  await db.query("select public.adjust_stock($1,null,2,'Reposição')", [sp]);
  await db.query("select public.edit_confirmed_order($1,3,$2)", [
    a.id,
    [{ productId: product, quantity: 2, addonIds: [] }],
  ]);
  assert.equal(
    (
      await db.query<{ stock: number }>(
        "select stock from public.store_products",
      )
    ).rows[0].stock,
    1,
  );
  await assert.rejects(
    () =>
      db.query("select public.edit_confirmed_order($1,3,$2)", [a.id, lines]),
    "stale version rejected",
  );
  await db.query("select public.edit_confirmed_order($1,4,$2)", [a.id, lines]);
  const item = (
    await db.query<{ id: string }>(
      "select id from public.order_items where order_id=$1",
      [a.id],
    )
  ).rows[0].id;
  await db.query("select public.change_order($1,'cancelled',$2)", [
    a.id,
    [item],
  ]);
  await db.query("select public.change_order($1,'cancelled',$2)", [
    a.id,
    [item],
  ]);
  assert.equal(
    (
      await db.query<{ stock: number }>(
        "select stock from public.store_products",
      )
    ).rows[0].stock,
    3,
  );
  assert.equal(
    (await db.query("select * from public.stock_movements")).rows.length,
    6,
    "initial + confirmation + adjustment + two deltas + one restoration",
  );
  await db.exec("reset role; set role anon;");
  await assert.rejects(() => db.query("select * from public.products"));
  const pub = (
    await db.query<{ data: any }>(
      "select public.public_store('teste-loja') data",
    )
  ).rows[0].data;
  assert.equal(pub.name, "Minha loja");
  assert.equal(
    pub.products[0].stock,
    10000,
    "hidden exact stock must not leak",
  );
  await db.close();
});
