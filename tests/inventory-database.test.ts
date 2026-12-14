import { test } from "node:test";
import assert from "node:assert/strict";
import { databaseFixture } from "./helpers/database";

test("Inventário usa a variação e a loja em saldos, vendas e movimentos", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  const owner = "41000000-0000-0000-0000-000000000001";
  const staff = "41000000-0000-0000-0000-000000000002";
  await db.exec(`insert into auth.users values('${owner}'),('${staff}');
    set request.jwt.claim.sub='${owner}'; set request.jwt.claim.role='authenticated'; set role authenticated;`);
  async function value<T>(sql: string, params: unknown[] = []) {
    return (await db.query<{ value: T }>(sql, params)).rows[0].value;
  }
  const org = await value<string>(
    "select public.create_organization('Teste','Loja 1','inventario-teste','5519999999999') value",
  );
  const shop = await value<string>("select id value from public.stores");
  await db.exec(
    `reset role; update public.organizations set plan_id='business' where id='${org}'; set role authenticated;`,
  );
  await db.query("select public.save_store($1,$2)", [
    shop,
    {
      organization_id: org,
      name: "Loja 1",
      slug: "inventario-teste",
      whatsapp: "5519999999999",
      published: true,
    },
  ]);
  const payload = {
    name: "Camiseta",
    minimum_quantity: 1,
    price_cents: 1000,
    stock_mode: "block",
  };
  const product = await value<string>(
    "select public.save_catalogue_product($1,$2,null,$3) value",
    [
      org,
      shop,
      {
        ...payload,
        variants: [
          { name: "P", delta: "8", stock_reason: "Saldo inicial P" },
          { name: "M", delta: "2", stock_reason: "Saldo inicial M" },
        ],
      },
    ],
  );
  const simple = await value<string>(
    "select public.save_catalogue_product($1,$2,null,$3) value",
    [
      org,
      shop,
      {
        ...payload,
        name: "Caneca",
        stock_delta: "5",
        stock_reason: "Saldo inicial",
      },
    ],
  );
  const untracked = await value<string>(
    "select public.save_catalogue_product($1,$2,null,$3) value",
    [org, shop, { ...payload, name: "Envelope", stock_mode: "untracked" }],
  );
  const sm = await value<string>(
    "select id value from public.product_variants where name='M'",
  );
  const sp = await value<string>(
    "select id value from public.store_products where product_id=$1",
    [product],
  );
  const su = await value<string>(
    "select id value from public.store_products where product_id=$1",
    [untracked],
  );
  const inventory = () =>
    value<{
      can_adjust: boolean;
      can_report: boolean;
      products: {
        id: string;
        name: string;
        stock: number | null;
        variants: { name: string; stock: number }[];
      }[];
    }>("select public.store_inventory($1) value", [shop]);
  const stockM = async () =>
    (await inventory()).products
      .find((p) => p.id === sp)
      ?.variants.find((v) => v.name === "M")?.stock;
  const history = (manual: boolean) =>
    value<{ reason: string; balance_before: number; balance_after: number }[]>(
      "select public.inventory_history($1,$2,$3) value",
      [sp, sm, manual],
    );
  const sales = () =>
    value<
      {
        name: string;
        units: number;
        variants: { name: string; units: number }[];
      }[]
    >(
      "select public.store_inventory_sales($1, now()-interval '1 day', now()+interval '1 day') value",
      [shop],
    );
  const report = await value<{ low_stock: { variant_name: string }[] }>(
    "select public.store_report($1) value",
    [shop],
  );
  assert.deepEqual(
    report.low_stock.map((row) => row.variant_name),
    ["M"],
  );
  assert.equal(
    (await inventory()).products.find((p) => p.id === sp)?.stock,
    null,
  );
  assert.equal(
    (await inventory()).products.find((p) => p.name === "Caneca")?.stock,
    5,
  );
  assert.equal(
    (await inventory()).products.find((p) => p.id === su)?.stock,
    null,
  );
  assert.equal(await stockM(), 2);
  await assert.rejects(
    db.query("select public.adjust_stock($1,null,3,'Entrada indevida')", [sp]),
    /variação/,
  );
  await assert.rejects(
    db.query("select public.adjust_stock($1,null,3,'Entrada indevida')", [su]),
    /sem controle/,
  );
  await db.query("select public.adjust_stock($1,$2,2,'Reposição')", [sp, sm]);
  assert.equal(await stockM(), 4);
  assert.deepEqual(
    (await history(true)).map(({ reason, balance_before, balance_after }) => [
      reason,
      balance_before,
      balance_after,
    ]),
    [
      ["Reposição", 2, 4],
      ["Saldo inicial M", 0, 2],
    ],
  );

  const lines = [
    { productId: product, variantId: sm, quantity: 1 },
    { productId: simple, quantity: 1 },
    { productId: untracked, quantity: 1 },
  ];
  await db.exec(
    "reset role; set role service_role; set request.jwt.claim.role='service_role';",
  );
  const order = await value<{ id: string }>(
    "select public.create_request($1,$2,$3,$4) value",
    [
      shop,
      "41000000-0000-0000-0000-000000000003",
      { name: "Cliente", fulfillment: "pickup" },
      JSON.stringify(lines),
    ],
  );
  await db.exec(
    "reset role; set role authenticated; set request.jwt.claim.role='authenticated';",
  );
  assert.equal(await stockM(), 4);
  assert.deepEqual(await sales(), []);
  await db.query("select public.change_order($1,'received')", [order.id]);
  await db.query("select public.change_order($1,'confirmed')", [order.id]);
  assert.equal(await stockM(), 3);
  assert.equal(
    (await sales()).find((row) => row.name === "Envelope")?.units,
    1,
  );
  const version = await value<number>(
    "select version value from public.orders where id=$1",
    [order.id],
  );
  await db.query("select public.edit_confirmed_order($1,$2,$3)", [
    order.id,
    version,
    JSON.stringify([{ ...lines[0], quantity: 2 }, ...lines.slice(1)]),
  ]);
  assert.equal(await stockM(), 2);
  const shirtSales = (await sales()).find((row) => row.name === "Camiseta");
  assert.equal(shirtSales?.units, 2);
  assert.equal(shirtSales?.variants[0].name, "M");
  assert.equal(shirtSales?.variants[0].units, 2);
  const restore = await value<string>(
    "select id value from public.order_items where order_id=$1 and variant_id=$2",
    [order.id, sm],
  );
  await db.query("select public.change_order($1,'cancelled',$2)", [
    order.id,
    [restore],
  ]);
  assert.equal(await stockM(), 4);
  assert.equal(
    (await inventory()).products.find((p) => p.name === "Caneca")?.stock,
    4,
  );
  assert.deepEqual(await sales(), []);
  assert.deepEqual(
    (await history(false))
      .slice(0, 3)
      .map(({ reason, balance_before, balance_after }) => [
        reason,
        balance_before,
        balance_after,
      ]),
    [
      ["cancel_restore", 2, 4],
      ["order_edit", 3, 2],
      ["order_confirmed", 4, 3],
    ],
  );
  assert.equal((await history(true)).length, 2);

  const otherShop = await value<string>(
    "select public.save_store(null,$1) value",
    [
      {
        organization_id: org,
        name: "Loja 2",
        slug: "inventario-teste-dois",
        whatsapp: "5519999999999",
        published: true,
      },
    ],
  );
  await db.query("select public.save_catalogue_product($1,$2,$3,$4)", [
    org,
    otherShop,
    product,
    {
      ...payload,
      low_stock: "10",
      variants: [
        {
          id: sm,
          name: "M",
          delta: "9",
          stock_reason: "Saldo da segunda loja",
        },
      ],
    },
  ]);
  const otherInventory = await value<{
    products: {
      variants: { name: string; stock: number }[];
      low_stock: number;
    }[];
  }>("select public.store_inventory($1) value", [otherShop]);
  assert.equal(otherInventory.products[0].low_stock, 10);
  assert.equal(
    otherInventory.products[0].variants.find((v) => v.name === "M")?.stock,
    9,
  );
  assert.equal(await stockM(), 4);
  const current = await inventory();
  const single = current.products.find((item) => item.name === "Caneca")!;
  const variantChange = { product: sp, variant: sm, expected: 4, quantity: 11 };
  const callBatch = (changes: object[]) =>
    value<number>(
      "select public.adjust_inventory_batch($1,$2,'Contagem de demonstração') value",
      [shop, JSON.stringify(changes)],
    );
  await assert.rejects(
    callBatch([
      variantChange,
      { product: single.id, variant: null, expected: 999, quantity: 12 },
    ]),
    /estoque de um dos itens mudou/,
  );
  assert.equal(await stockM(), 4);
  assert.equal(
    await callBatch([
      variantChange,
      {
        product: single.id,
        variant: null,
        expected: single.stock,
        quantity: 12,
      },
    ]),
    2,
  );
  assert.equal(await stockM(), 11);
  assert.equal(
    (await inventory()).products.find((item) => item.id === single.id)?.stock,
    12,
  );
  assert.equal((await history(true))[0].balance_after, 11);

  await db.query("select public.set_member($1,$2,$3,$4)", [
    org,
    staff,
    ["reports"],
    [shop],
  ]);
  await db.exec(`set request.jwt.claim.sub='${staff}';`);
  assert.equal((await inventory()).can_report, true);
  assert.equal((await inventory()).can_adjust, false);
  await assert.rejects(history(false), /permissão/);
  await assert.rejects(
    db.query("select public.store_inventory($1)", [otherShop]),
    /permissão/,
  );
  assert.equal(
    (await db.query("select id from public.stock_movements")).rows.length,
    0,
  );
  await assert.rejects(
    db.query("select public.adjust_stock($1,$2,1,'Reposição')", [sp, sm]),
    /permissão/,
  );
});
