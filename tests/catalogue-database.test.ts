import { test } from "node:test";
import assert from "node:assert/strict";
import { databaseFixture } from "./helpers/database";
const owner = "30000000-0000-0000-0000-000000000001";
const staff = "30000000-0000-0000-0000-000000000002";
test("PostgreSQL: catálogo completo, preços reais e permissão compartilhada", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  await db.exec(
    `insert into auth.users values('${owner}'),('${staff}');set request.jwt.claim.sub='${owner}';set request.jwt.claim.role='authenticated';set role authenticated;`,
  );
  const org = (
    await db.query<{ id: string }>(
      "select public.create_organization('Empresa','Loja 1','loja-completa','5519999999999') id",
    )
  ).rows[0].id;
  const store = (await db.query<{ id: string }>("select id from public.stores"))
    .rows[0].id;
  await db.exec(
    `reset role;update public.organizations set plan_id='business' where id='${org}';set role authenticated;`,
  );
  await db.query("select public.save_store($1,$2)", [
    store,
    {
      organization_id: org,
      name: "Loja 1",
      slug: "loja-completa",
      whatsapp: "5519999999999",
      published: true,
    },
  ]);
  const payload = {
    name: "Kit",
    description: "Personalizado",
    category: "Kits",
    sku: "KIT",
    unit: "un",
    minimum_quantity: 1,
    price_cents: 2000,
    stock_mode: "untracked",
    variants: [{ name: "Azul / M", sku: "AZ-M", price: "25" }],
    groups: [
      {
        name: "Embalagem",
        minimum: 1,
        maximum: 1,
        options: [{ name: "Presente", price_cents: 300, available: true }],
      },
    ],
    tiers: [{ minimum: 10, price_cents: 1700 }],
  };
  const product = (
    await db.query<{ id: string }>(
      "select public.save_catalogue_product($1,$2,null,$3) id",
      [org, store, payload],
    )
  ).rows[0].id;
  const variant = (
    await db.query<{ id: string }>("select id from public.product_variants")
  ).rows[0].id;
  const option = (
    await db.query<{ id: string }>("select id from public.addon_options")
  ).rows[0].id;
  const group = (
    await db.query<{ id: string }>("select id from public.addon_groups")
  ).rows[0].id;
  await db.query("select public.save_catalogue_product($1,$2,$3,$4)", [
    org,
    store,
    product,
    {
      ...payload,
      variants: [{ ...payload.variants[0], id: variant }],
      groups: [
        {
          ...payload.groups[0],
          id: group,
          options: [{ ...payload.groups[0].options[0], id: option }],
        },
      ],
    },
  ]);
  await db.query("select public.set_member($1,$2,$3,$4)", [
    org,
    staff,
    ["products"],
    [store],
  ]);
  await db.exec(`set request.jwt.claim.sub='${staff}';`);
  await assert.rejects(() =>
    db.query("select public.save_catalogue_product($1,$2,$3,$4)", [
      org,
      store,
      product,
      { ...payload, name: "Alteração indevida" },
    ]),
  );
  await db.query("select public.save_store_product($1,$2,$3)", [
    store,
    product,
    { price_cents: 2600, stock_mode: "untracked" },
  ]);
  await db.exec(`set request.jwt.claim.sub='${owner}';`);
  await db.query("select public.set_member($1,$2,$3,$4)", [
    org,
    staff,
    ["products", "catalogue"],
    [store],
  ]);
  await db.exec(`set request.jwt.claim.sub='${staff}';`);
  await db.query("select public.save_catalogue_product($1,$2,$3,$4)", [
    org,
    store,
    product,
    { ...payload, name: "Kit atualizado", variants: [], groups: [], tiers: [] },
  ]);
  assert.equal(
    (await db.query<{ name: string }>("select name from public.products"))
      .rows[0].name,
    "Kit atualizado",
  );
  await db.exec("reset role;set request.jwt.claim.role='service_role';");
  const buyer = { name: "Comprador", fulfillment: "pickup" };
  await assert.rejects(() =>
    db.query("select public.create_request($1,gen_random_uuid(),$2,$3)", [
      store,
      buyer,
      [{ productId: product, quantity: 10, variantId: variant, addonIds: [] }],
    ]),
  );
  const order = (
    await db.query<{ data: { id: string } }>(
      "select public.create_request($1,gen_random_uuid(),$2,$3) data",
      [
        store,
        buyer,
        [
          {
            productId: product,
            quantity: 10,
            variantId: variant,
            addonIds: [option],
            unitPrice: 1,
          },
        ],
      ],
    )
  ).rows[0].data;
  const item = (
    await db.query<{ quantity: number; unit_price_cents: number }>(
      "select quantity,unit_price_cents from public.order_items where order_id=$1",
      [order.id],
    )
  ).rows[0];
  assert.equal(
    item.unit_price_cents,
    2000,
    "1700 tier + 300 addon, client-supplied price ignored",
  );
  assert.equal(item.quantity, 10);
  await db.exec(
    "set request.jwt.claim.role='authenticated';set role authenticated;",
  );
  await db.query("select public.reorder_categories($1,$2)", [
    org,
    (
      await db.query<{ id: string }>("select id from public.categories")
    ).rows.map((c) => c.id),
  ]);
  await assert.rejects(
    () => db.query("select public.store_report($1)", [store]),
    "Funcionário sem permissão de relatórios não tem acesso",
  );
  await db.exec(`set request.jwt.claim.sub='${owner}';`);
  const report = (
    await db.query<{ data: any }>("select public.store_report($1) data", [
      store,
    ])
  ).rows[0].data;
  assert.equal(report.requests, 1);
  assert.equal(report.confirmed, 0);
  assert.equal(report.advanced.completed_value_cents, 0);
});

test("PostgreSQL: edição de fotos, disponibilidade e remoção explícita de faixas e grupos", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  await db.exec(
    `insert into auth.users values('${owner}');set request.jwt.claim.sub='${owner}';set request.jwt.claim.role='authenticated';set role authenticated;`,
  );
  const org = (
    await db.query<{ id: string }>(
      "select public.create_organization('Edição','Loja','loja-edicao','5519999999999') id",
    )
  ).rows[0].id;
  const shop = (await db.query<{ id: string }>("select id from public.stores"))
    .rows[0].id;
  await db.exec(
    `reset role;update public.organizations set plan_id='business' where id='${org}';set role authenticated;`,
  );
  const data = {
    name: "Produto",
    minimum_quantity: 1,
    price_cents: 1000,
    stock_mode: "untracked",
    variants: [{ name: "M", price: "12" }],
    groups: [
      {
        name: "Extra",
        minimum: 0,
        maximum: 1,
        options: [{ name: "Embalagem", price_cents: 100 }],
      },
    ],
    tiers: [{ minimum: 5, price_cents: 800 }],
  };
  const product = (
    await db.query<{ id: string }>(
      "select public.save_catalogue_product($1,$2,null,$3) id",
      [org, shop, data],
    )
  ).rows[0].id;
  const variant = (
    await db.query<{ id: string }>("select id from public.product_variants")
  ).rows[0].id;
  const group = (
    await db.query<{ id: string }>("select id from public.addon_groups")
  ).rows[0].id;
  await db.exec("reset role");
  const images = (
    await db.query<{ id: string }>(
      "insert into public.product_images(organization_id,product_id,path,bytes,position) values($1,$2,'qa/a.jpg',100,0),($1,$2,'qa/b.jpg',100,1) returning id",
      [org, product],
    )
  ).rows.map((row) => row.id);
  await db.exec("set role authenticated");
  const edited = {
    ...data,
    variants: [{ id: variant, name: "M", price: "12", available: false }],
    groups: [],
    tiers: [],
    clear_tiers: true,
    removed_group_ids: [group],
    image_order: [...images].reverse(),
  };
  await db.query("select public.save_catalogue_product($1,$2,$3,$4)", [
    org,
    shop,
    product,
    edited,
  ]);
  assert.equal(
    (await db.query("select * from public.product_quantity_prices")).rows
      .length,
    0,
  );
  assert.equal(
    (await db.query("select * from public.product_addon_groups")).rows.length,
    0,
  );
  assert.equal(
    (
      await db.query<{ available: boolean }>(
        "select available from public.store_variants",
      )
    ).rows[0].available,
    false,
  );
  assert.deepEqual(
    (
      await db.query<{ id: string }>(
        "select id from public.product_images order by position",
      )
    ).rows.map((row) => row.id),
    [...images].reverse(),
  );
  await assert.rejects(() =>
    db.query("select public.save_catalogue_product($1,$2,$3,$4)", [
      org,
      shop,
      product,
      { ...edited, name: "Não salvar", image_order: [images[0], images[0]] },
    ]),
  );
  assert.equal(
    (await db.query<{ name: string }>("select name from public.products"))
      .rows[0].name,
    "Produto",
  );
});
