import { test } from "node:test";
import assert from "node:assert/strict";
import {
  paletteFor,
  readableOn,
  defaultPalette,
} from "../src/domain/appearance";
import { validateAddress, formatAddress } from "../src/domain/address";
import { databaseFixture } from "./helpers/database";
test("cinco cores válidas e texto contrastante nos botões", () => {
  assert.equal(paletteFor({ cards: "invalid" }).cards, defaultPalette.cards);
  assert.equal(readableOn("#ffffff"), "#101828");
  assert.equal(readableOn("#000000"), "#ffffff");
});
test("endereço separado exige CEP, logradouro, bairro, cidade, UF e número", () => {
  const value = {
    cep: "01001-000",
    street: "Praça da Sé",
    district: "Sé",
    city: "São Paulo",
    state: "SP",
    number: "S/N",
    complement: "",
  };
  assert.equal(validateAddress(value).cep, "01001000");
  assert.match(formatAddress(value), /S\/N/);
  for (const key of ["cep", "street", "district", "city", "state", "number"])
    assert.throws(() => validateAddress({ ...value, [key]: "" }));
});
test("PostgreSQL: aparência isolada, banners e endereço preservados com redução de plano", async (t) => {
  const db = await databaseFixture();
  t.after(() => db.close());
  const owner = "70000000-0000-0000-0000-000000000001";
  await db.exec(
    `insert into auth.users values('${owner}');set request.jwt.claim.sub='${owner}';set request.jwt.claim.role='authenticated';set role authenticated;`,
  );
  const org = (
    await db.query<{ id: string }>(
      "select public.create_organization('Aparência','Loja','loja-aparencia','5519999999999') id",
    )
  ).rows[0].id;
  const shop = (await db.query<{ id: string }>("select id from public.stores"))
    .rows[0].id;
  const data = {
    organization_id: org,
    name: "Loja",
    slug: "loja-aparencia",
    whatsapp: "5519999999999",
    published: true,
    palette: defaultPalette,
    address_details: {
      cep: "01001000",
      street: "Praça da Sé",
      district: "Sé",
      city: "São Paulo",
      state: "SP",
      number: "10",
      complement: "",
    },
  };
  await assert.rejects(() =>
    db.query("select public.save_store($1,$2)", [shop, data]),
  );
  await db.exec(
    `reset role;update public.organizations set plan_id='pro' where id='${org}';`,
  );
  await db.query(
    "insert into public.store_banners(organization_id,store_id,path,bytes) values($1,$2,'qa/banner.jpg',100)",
    [org, shop],
  );
  await db.exec("set role authenticated");
  await db.query("select public.save_store($1,$2)", [shop, data]);
  let result = (
    await db.query<{ data: any }>(
      "select public.public_store('loja-aparencia') data",
    )
  ).rows[0].data;
  assert.deepEqual(result.palette, defaultPalette);
  assert.deepEqual(result.banners, ["qa/banner.jpg"]);
  assert.match(result.address, /Praça da Sé, 10/);
  const canonical = (
    await db.query<{ address_details: any }>(
      "select address_details from public.store_settings where id=$1",
      [shop],
    )
  ).rows[0].address_details;
  assert.equal(canonical.city_id, "3550308");
  await assert.rejects(() =>
    db.query("select public.save_store($1,$2)", [
      shop,
      {
        ...data,
        address_details: { ...data.address_details, city: "Sao Paulu" },
      },
    ]),
  );
  await db.query("select public.save_store($1,$2)", [
    shop,
    { ...data, segment: "food" },
  ]);
  assert.equal(
    (
      await db.query<{ segment: string }>(
        "select segment from public.stores where id=$1",
        [shop],
      )
    ).rows[0].segment,
    "food",
  );
  await db.query("select public.save_store($1,$2)", [
    shop,
    {
      organization_id: org,
      appearance_only: true,
      palette: { ...defaultPalette, background: "#eeeeee" },
    },
  ]);
  assert.equal(
    (
      await db.query<{ data: any }>(
        "select public.public_store('loja-aparencia') data",
      )
    ).rows[0].data.address,
    result.address,
  );
  await assert.rejects(() =>
    db.query("select public.save_store($1,$2)", [
      shop,
      { ...data, palette: { ...defaultPalette, text: "url(x)" } },
    ]),
  );
  await db.exec(
    `reset role;update public.organizations set plan_id='free' where id='${org}';set role authenticated;`,
  );
  result = (
    await db.query<{ data: any }>(
      "select public.public_store('loja-aparencia') data",
    )
  ).rows[0].data;
  assert.equal(result.palette, undefined);
  assert.equal(result.banners, undefined);
  await db.exec("reset role");
  assert.equal(
    (await db.query("select * from public.store_banners")).rows.length,
    1,
  );
});
