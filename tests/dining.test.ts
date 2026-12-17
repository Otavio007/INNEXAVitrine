import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validCpf,
  formatCpf,
  maskCpf,
  validateDiningBuyer,
} from "../src/domain/dining";
import { databaseFixture } from "./helpers/database";
test("CPF e mesa: validação e máscara", () => {
  assert.equal(validCpf("529.982.247-25"), true);
  for (const bad of ["11111111111", "52998224724", "123", ""])
    assert.equal(validCpf(bad), false);
  assert.equal(formatCpf("52998224725"), "529.982.247-25");
  assert.equal(maskCpf("52998224725"), "***.***.247-25");
  assert.throws(() => validateDiningBuyer("", "52998224725", "1"));
  assert.throws(() => validateDiningBuyer("Cliente", "52998224725", ""));
  assert.throws(() => validateDiningBuyer("Cliente", "52998224725", "0"));
});
test("Restaurante: CPF e mesa obrigatórios, idempotência, soma sem duplicação e bloqueio sem carrinho", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  const owner = "81000000-0000-0000-0000-000000000001",
    other = "81000000-0000-0000-0000-000000000002";
  await db.exec(
    "insert into auth.users values('" +
      owner +
      "'),('" +
      other +
      "');set request.jwt.claim.sub='" +
      owner +
      "';set request.jwt.claim.role='authenticated';set role authenticated;",
  );
  const org = (
    await db.query<any>(
      "select public.create_organization('Café','Café','mesa-teste','5519999999999','food') id",
    )
  ).rows[0].id;
  const shop = (await db.query<any>("select id from public.stores")).rows[0].id;
  await db.query("select public.save_store($1,$2)", [
    shop,
    {
      organization_id: org,
      name: "Café",
      slug: "mesa-teste",
      whatsapp: "5519999999999",
      published: true,
      segment: "food",
      settings: {
        pickup: false,
        delivery: false,
        phone_required: true,
        cart_enabled: true,
      },
    },
  ]);
  const product = (
    await db.query<any>(
      "select public.save_catalogue_product($1,$2,null,$3) id",
      [
        org,
        shop,
        {
          name: "Café",
          price_cents: 1000,
          minimum_quantity: 1,
          stock_mode: "untracked",
          variants: [],
          groups: [],
          tiers: [],
        },
      ],
    )
  ).rows[0].id;
  await db.query("select public.save_store_product($1,$2,$3)", [
    shop,
    product,
    {
      price_cents: 1000,
      published: true,
      available: true,
      stock_mode: "untracked",
    },
  ]);
  await db.exec("reset role;set request.jwt.claim.role='service_role';");
  assert.equal(
    (
      await db.query<any>(
        "select public.public_store('mesa-teste')->>'phoneRequired' as flag",
      )
    ).rows[0].flag,
    "true",
  );
  const lines = [{ productId: product, quantity: 2, addonIds: [] }],
    buyer = {
      name: "Cliente teste",
      phone: "+55 (19) 99999-8888",
      cpf: "529.982.247-25",
      tableNumber: 4,
      fulfillment: "delivery",
      address: "ignorar",
      payment: "ignorar",
    };
  for (const b of [
    { ...buyer, cpf: "" },
    { ...buyer, cpf: "11111111111" },
    { ...buyer, tableNumber: 0 },
    { ...buyer, tableNumber: "" },
  ])
    await assert.rejects(() =>
      db.query("select public.create_request($1,gen_random_uuid(),$2,$3)", [
        shop,
        b,
        lines,
      ]),
    );
  const key = "81000000-0000-0000-0000-000000000010";
  const first = (
    await db.query<any>("select public.create_request($1,$2,$3,$4) data", [
      shop,
      key,
      buyer,
      lines,
    ])
  ).rows[0].data;
  await db.query("select public.create_request($1,$2,$3,$4)", [
    shop,
    key,
    { ...buyer, cpf: "11111111111", tableNumber: 99 },
    lines,
  ]);
  await db.query("select public.create_request($1,gen_random_uuid(),$2,$3)", [
    shop,
    buyer,
    lines,
  ]);
  assert.equal(
    (await db.query<any>("select buyer_phone from public.orders limit 1"))
      .rows[0].buyer_phone,
    "5519999998888",
  );
  await db.query("select public.create_request($1,gen_random_uuid(),$2,$3)", [
    shop,
    { ...buyer, tableNumber: 5 },
    lines,
  ]);
  const order = (
    await db.query<any>("select * from public.orders where id=$1", [first.id])
  ).rows[0];
  assert.equal(order.fulfillment, "dine_in");
  assert.equal(order.delivery_fee_cents, 0);
  assert.equal(order.buyer_cpf, "52998224725");
  assert.equal(order.table_number, 4);
  assert.equal(order.address, "");
  assert.equal(order.payment_preference, "");
  await db.exec(
    "set request.jwt.claim.role='authenticated';set role authenticated;",
  );
  const bills = (
    await db.query<any>("select public.dining_bills($1) data", [shop])
  ).rows[0].data;
  assert.equal(
    (await db.query<any>("select buyer_cpf_masked from public.orders limit 1"))
      .rows[0].buyer_cpf_masked,
    "***.***.247-25",
  );
  assert.equal(bills.length, 2);
  assert.equal(bills[0].order_count, 2);
  assert.equal(bills[0].total_cents, 4000);
  assert.equal(JSON.stringify(bills).includes("52998224725"), false);
  await db.exec("set request.jwt.claim.sub='" + other + "';");
  await assert.rejects(() =>
    db.query("select public.dining_bills($1)", [shop]),
  );
  await db.exec(
    "set request.jwt.claim.sub='" +
      owner +
      "';reset role;update public.orders set status='cancelled' where id='" +
      first.id +
      "';set role authenticated;",
  );
  assert.equal(
    (await db.query<any>("select public.dining_bills($1) data", [shop])).rows[0]
      .data[0].total_cents,
    2000,
  );
  await db.query("select public.save_store($1,$2)", [
    shop,
    {
      organization_id: org,
      appearance_only: true,
      settings: { cart_enabled: false },
    },
  ]);
  const publicShop = (
    await db.query<any>("select public.public_store('mesa-teste') data")
  ).rows[0].data;
  assert.equal(publicShop.cartEnabled, false);
  assert.equal(JSON.stringify(publicShop).includes("52998224725"), false);
  await db.exec("reset role;set request.jwt.claim.role='service_role';");
  await assert.rejects(() =>
    db.query("select public.create_request($1,gen_random_uuid(),$2,$3)", [
      shop,
      buyer,
      lines,
    ]),
  );
});
