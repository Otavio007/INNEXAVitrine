import { test } from "node:test";
import assert from "node:assert/strict";
import { databaseFixture } from "./helpers/database";
test("Google: links independentes por loja, planos e pedido", async (t) => {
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

  const links = {
    profile: "https://maps.app.goo.gl/abc",
    review: "https://g.page/r/xyz/review",
    showProfile: true,
    showReview: false,
    afterOrder: true,
  };
  const save = (
    google = links,
    cart_enabled = true,
    id: string | null = shop,
    slug = data.slug,
  ) =>
    db.query("select public.save_store($1,$2)", [
      id,
      { ...data, slug, settings: { google, cart_enabled } },
    ]);
  const read = async () =>
    (
      await db.query<{ data: any }>(
        "select public.public_store('loja-aparencia') data",
      )
    ).rows[0].data.google;
  await assert.rejects(() => save(), /Pro ou Business/);
  const plan = async (id: string) =>
    db.exec(
      "reset role;update public.organizations set plan_id='" +
        id +
        "';set role authenticated",
    );
  await plan("pro");
  await assert.rejects(
    () => save({ ...links, review: "https://g.page.example.org/r/abc" }),
    /google_links_valid/,
  );
  await assert.rejects(
    () => save({ ...links, review: "" }),
    /google_links_valid/,
  );
  await save();
  assert.deepEqual(await read(), {
    profile: links.profile,
    afterOrder: links.review,
  });
  await save(
    { ...links, profile: "https://www.google.com/maps/place/other" },
    true,
    null,
    "loja-outra",
  );
  assert.deepEqual(await read(), {
    profile: links.profile,
    afterOrder: links.review,
  });
  await plan("business");
  await save({ ...links, showProfile: false, showReview: true }, false);
  assert.deepEqual(await read(), { review: links.review });
  await plan("free");
  assert.equal(await read(), null);
  await plan("pro");
  assert.deepEqual(await read(), { review: links.review });
  await save({ ...links, showProfile: false, afterOrder: false });
  assert.deepEqual(await read(), {});
});
import {
  validGoogleLink,
  validReviews,
  emptyReviews,
} from "../src/domain/googleReviews";
test("Google: links opcionais e validação dos destinos", () => {
  assert.ok(validReviews(emptyReviews));
  for (const key of ["showProfile", "showReview", "afterOrder"])
    assert.equal(validReviews({ ...emptyReviews, [key]: true }), false);
  for (const url of [
    "https://maps.app.goo.gl/test",
    "https://g.page/r/abc/review",
    "https://www.google.com.br/maps/place/Loja",
    "https://search.google.com/local/writereview?placeid=abc",
    "https://share.google/abc",
  ])
    assert.ok(validGoogleLink(url));
  for (const url of [
    "http://g.page/abc",
    "https://google.com.fake/maps/a",
    "https://g.page@fake.org/a",
    "javascript:alert(1)",
    "https://www.google.com/url?q=abc",
  ])
    assert.equal(validGoogleLink(url), false);
});
