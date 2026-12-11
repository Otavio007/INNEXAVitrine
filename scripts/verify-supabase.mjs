import { createClient } from "@supabase/supabase-js";
import { randomUUID, randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
process.loadEnvFile(".env");
const url = process.env.SUPABASE_URL;
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const clients = [];
const users = [];
const organizations = [];
const checks = [];
const uploadedPaths = [];
let passed = false;
async function result(promise, label) {
  const response = await promise;
  if (response.error)
    throw new Error(
      `${label}: ${response.error.code ?? response.error.status ?? "error"} — ${response.error.message}`,
    );
  return response.data;
}
async function rpc(client, name, args) {
  return result(client.rpc(name, args), name);
}
async function account() {
  const email = `innexa-qa-${randomUUID()}@example.invalid`;
  const password = `Aa!${randomBytes(24).toString("hex")}`;
  let created;
  if (process.env.QA_PUBLIC_SIGNUP === "1") {
    const settingsResponse = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY },
    });
    const settings = await settingsResponse.json();
    assert.equal(
      settings.mailer_autoconfirm,
      true,
      "Public signup test requires email autoconfirm, preventing test emails",
    );
    const registrationClient = createClient(
      url,
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    clients.push(registrationClient);
    created = await result(
      registrationClient.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: "Conta QA",
            whatsapp: "5519995203113",
            city: "Campinas",
            cnpj: null,
          },
        },
      }),
      "public signup",
    );
    assert.ok(
      created.session,
      "Signup must return a session without email confirmation",
    );
    assert.equal(created.user.user_metadata.city, "Campinas");
    checks.push(
      "Public signup immediately returns a session and preserves registration metadata without email confirmation",
    );
  } else
    created = await result(
      admin.auth.admin.createUser({ email, password, email_confirm: true }),
      "temporary user",
    );
  users.push(created.user.id);
  const client = createClient(url, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  clients.push(client);
  await result(
    client.auth.signInWithPassword({ email, password }),
    "password login",
  );
  return { client, email, password, id: created.user.id };
}
try {
  const a = await account();
  const b = await account();
  checks.push("Authentication with temporary test accounts");
  const org = await rpc(a.client, "create_organization", {
    org_name: "INNEXA QA — temporário",
    shop_name: "Loja de teste temporária",
    shop_slug: `qa-${randomUUID()}`,
    phone: "5519995203113",
    segment_name: "retail",
  });
  organizations.push(org);
  const stores = await result(
    a.client
      .from("stores")
      .select("*,store_settings!store_settings_id_fkey(*)")
      .eq("organization_id", org),
    "store relation",
  );
  assert.equal(stores.length, 1);
  const store = stores[0];
  await result(
    admin.from("organizations").update({ plan_id: "business" }).eq("id", org),
    "test plan configuration",
  );
  await result(
    admin
      .from("store_settings")
      .update({ seo_enabled: false })
      .eq("id", store.id),
    "test SEO setting",
  );
  await rpc(a.client, "save_store", {
    shop: store.id,
    data: {
      organization_id: org,
      name: store.name,
      slug: store.slug,
      whatsapp: store.whatsapp,
      published: true,
    },
  });
  const product = await rpc(a.client, "save_catalogue_product", {
    org,
    shop: store.id,
    item: null,
    data: {
      name: "Produto QA",
      description: "Criado apenas para validação",
      category: "Teste",
      sku: "QA-ONLY",
      unit: "un",
      minimum_quantity: 1,
      price_cents: 1500,
      stock_mode: "block",
      variants: [],
      groups: [],
      tiers: [],
    },
  });
  const sp = await result(
    a.client
      .from("store_products")
      .select("id,stock")
      .eq("product_id", product)
      .eq("store_id", store.id)
      .single(),
    "store product",
  );
  await rpc(a.client, "adjust_stock", {
    shop_product: sp.id,
    variant: null,
    delta: 1,
    reason_text: "QA entrada temporária",
  });
  assert.equal(
    (
      await result(
        b.client.from("products").select("id").eq("organization_id", org),
        "other tenant read",
      )
    ).length,
    0,
  );
  const blocked = await b.client.rpc("adjust_stock", {
    shop_product: sp.id,
    variant: null,
    delta: 10,
    reason_text: "QA sem permissão",
  });
  assert.ok(blocked.error);
  checks.push("Tenant isolation and permission checks");
  const args = {
    shop: store.id,
    key: randomUUID(),
    buyer: { name: "Comprador QA", fulfillment: "pickup" },
    lines: [{ productId: product, quantity: 1, addonIds: [] }],
  };
  const first = await rpc(admin, "create_request", args);
  const repeated = await rpc(admin, "create_request", args);
  assert.equal(first.id, repeated.id);
  const second = await rpc(admin, "create_request", {
    ...args,
    key: randomUUID(),
  });
  assert.equal(
    (
      await result(
        a.client
          .from("store_products")
          .select("stock")
          .eq("id", sp.id)
          .single(),
        "stock before confirmation",
      )
    ).stock,
    1,
  );
  for (const order of [first, second])
    await rpc(a.client, "change_order", {
      order_ref: order.id,
      next_status: "received",
    });
  const confirmations = await Promise.all(
    [first, second].map((order) =>
      a.client.rpc("change_order", {
        order_ref: order.id,
        next_status: "confirmed",
      }),
    ),
  );
  assert.equal(confirmations.filter((r) => !r.error).length, 1);
  assert.equal(confirmations.filter((r) => r.error).length, 1);
  checks.push("Concurrent confirmations cannot consume the same last unit");
  const confirmed = confirmations[0].error ? second : first;
  const items = await result(
    a.client.from("order_items").select("id").eq("order_id", confirmed.id),
    "confirmed items",
  );
  await rpc(a.client, "change_order", {
    order_ref: confirmed.id,
    next_status: "cancelled",
    restore_items: items.map((i) => i.id),
  });
  await rpc(a.client, "change_order", {
    order_ref: confirmed.id,
    next_status: "cancelled",
    restore_items: items.map((i) => i.id),
  });
  assert.equal(
    (
      await result(
        a.client
          .from("store_products")
          .select("stock")
          .eq("id", sp.id)
          .single(),
        "restored stock",
      )
    ).stock,
    1,
  );
  checks.push(
    "Request idempotency, no reservation, and one-time cancellation restoration",
  );
  await result(
    a.client
      .from("products")
      .select(
        "*,categories(name),product_images(*),product_variants(*),product_addon_groups(*,addon_groups(*,addon_options(*))),store_products(*,store_variants(*),product_quantity_prices(*))",
      )
      .eq("organization_id", org),
    "dashboard relations",
  );
  const anonymous = createClient(
    url,
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const publicShop = await rpc(anonymous, "public_store", {
    shop_slug: store.slug,
  });
  assert.equal(publicShop.name, store.name);
  assert.equal(publicShop.products[0].stock, 10000);
  assert.ok(!JSON.stringify(publicShop).includes(a.email));
  checks.push("Dashboard relations and sanitized public storefront");
  if (process.env.QA_BROWSER === "1") {
    const root = process.env.TEST_URL || "http://localhost:8088";
    const { data: session } = await a.client.auth.getSession();
    const form = new FormData();
    form.append("organizationId", org);
    form.append("productId", product);
    form.append(
      "image",
      new Blob([await readFile("public/media/cappuccino.jpg")], {
        type: "image/jpeg",
      }),
      "qa-photo.jpg",
    );
    const imageResponse = await fetch(`${root}/api/image`, {
      method: "POST",
      headers: { Authorization: `Bearer ${session.session.access_token}` },
      body: form,
    });
    const image = await imageResponse.json();
    if (!imageResponse.ok)
      throw new Error(`Image endpoint: ${imageResponse.status} ${image.error}`);
    uploadedPaths.push(image.path);
    const bannerForm = new FormData();
    bannerForm.append("storeId", store.id);
    bannerForm.append(
      "image",
      new Blob([await readFile("public/media/coffee-cover.jpg")], {
        type: "image/jpeg",
      }),
      "qa-banner.jpg",
    );
    const bannerResponse = await fetch(root + "/api/banner", {
      method: "POST",
      headers: { Authorization: "Bearer " + session.session.access_token },
      body: bannerForm,
    });
    const banner = await bannerResponse.json();
    assert.equal(bannerResponse.status, 200, JSON.stringify(banner));
    uploadedPaths.push(banner.path);
    assert.equal(
      (await fetch(root + "/api/image?path=" + encodeURIComponent(banner.path)))
        .status,
      200,
    );
    checks.push("Banner upload, quota metadata and published image delivery");
    const publicImage = await fetch(
      `${root}/api/image?path=${encodeURIComponent(image.path)}`,
    );
    assert.equal(publicImage.status, 200);
    assert.match(publicImage.headers.get("content-type"), /image\//);
    const orderResponse = await fetch(`${root}/api/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeId: store.id,
        key: randomUUID(),
        buyer: { name: "QA HTTP", fulfillment: "pickup" },
        lines: args.lines,
      }),
    });
    const order = await orderResponse.json();
    if (!orderResponse.ok)
      throw new Error(`Order endpoint: ${orderResponse.status} ${order.error}`);
    assert.match(order.whatsappUrl, /^https:\/\/wa\.me\/5519995203113\?text=/);
    checks.push(
      "Authenticated image upload and public image delivery; HTTP order request saved before WhatsApp link",
    );
    const { chromium } = await import("@playwright/test");
    const browser = await chromium.launch({ headless: true, timeout: 20000 });
    try {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 1000 },
      });
      page.setDefaultTimeout(20000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`${root}/auth`, { waitUntil: "networkidle" });
      await page
        .getByRole("textbox", { name: "Email", exact: true })
        .fill(a.email);
      await page.getByLabel("Senha", { exact: true }).fill(a.password);
      await page
        .getByRole("button", { name: "Entrar", exact: true })
        .last()
        .click();
      await page.waitForURL("**/dashboard");
      await page.getByText("Seu próximo passo", { exact: true }).waitFor();
      await mkdir("qa", { recursive: true });
      await page.screenshot({ path: "qa/dashboard-authenticated.png" });
      await page.getByText("Categorias", { exact: true }).first().click();
      await page
        .getByRole("textbox", { name: "Nome", exact: true })
        .fill("Categoria QA pelo painel");
      await page
        .getByRole("button", { name: "Salvar categoria", exact: true })
        .click();
      await page
        .getByText("Categoria QA pelo painel", { exact: true })
        .waitFor();
      await page.getByText("Relatórios", { exact: true }).first().click();
      await page
        .getByText("Produtos mais visualizados", { exact: true })
        .waitFor();
      await page.screenshot({ path: "qa/reports-authenticated.png" });
      await page.route("https://viacep.com.br/ws/01001000/json/", (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            logradouro: "Praça da Sé",
            bairro: "Sé",
            localidade: "São Paulo",
            uf: "SP",
          }),
        }),
      );
      await page.getByText("Lojas", { exact: true }).first().click();
      await page
        .getByRole("button", { name: "Editar loja", exact: true })
        .first()
        .click();
      await page
        .getByRole("textbox", { name: "CEP", exact: true })
        .fill("01001-000");
      await page
        .getByRole("button", { name: "Buscar CEP", exact: true })
        .click();
      await page
        .getByText(
          "Endereço localizado. Confira os dados e informe o número.",
          { exact: true },
        )
        .waitFor();
      assert.equal(
        await page
          .getByRole("textbox", { name: "Cidade da loja", exact: true })
          .inputValue(),
        "São Paulo — SP",
      );
      await page
        .getByRole("textbox", { name: "Número", exact: true })
        .fill("10");
      await page.getByRole("button", { name: "Salvar", exact: true }).click();
      await page.getByRole("alert").filter({ hasText: "Salvo." }).waitFor();
      await page
        .getByRole("button", { name: "Editar loja", exact: true })
        .first()
        .click();
      await page
        .getByRole("textbox", { name: "Fundo", exact: true })
        .fill("#edf2f4");
      await page
        .getByRole("textbox", { name: "Cards", exact: true })
        .fill("#253b48");
      await page
        .getByRole("textbox", { name: "Texto principal", exact: true })
        .fill("#ffffff");
      await page
        .getByRole("textbox", { name: "Texto secundário", exact: true })
        .fill("#c2cfd7");
      await page
        .getByRole("button", { name: "Salvar aparência", exact: true })
        .click();
      await page
        .getByRole("alert")
        .filter({ hasText: "Aparência salva." })
        .waitFor();
      const configured = await rpc(anonymous, "public_store", {
        shop_slug: store.slug,
      });
      assert.equal(configured.palette.cards, "#253b48");
      assert.match(configured.address, /Praça da Sé, 10/);
      const chooserPromise = page.waitForEvent("filechooser");
      await page
        .getByRole("button", { name: "Enviar logo", exact: true })
        .click();
      await (await chooserPromise).setFiles("public/media/cappuccino.jpg");
      await page
        .getByRole("alert")
        .filter({ hasText: "Logo salva e atualizada na vitrine." })
        .waitFor();
      let logoShop = await rpc(anonymous, "public_store", {
        shop_slug: store.slug,
      });
      const firstLogo = logoShop.logo;
      assert.ok(firstLogo);
      uploadedPaths.push(firstLogo);
      assert.equal(
        logoShop.banners.length,
        1,
        "Logo is not included in banners",
      );
      assert.equal(
        (await fetch(root + "/api/image?path=" + encodeURIComponent(firstLogo)))
          .status,
        200,
      );
      const storefront = await browser.newPage({
        viewport: { width: 1440, height: 900 },
      });
      await storefront.goto(root + "/s/" + store.slug, {
        waitUntil: "networkidle",
      });
      const logoImage = storefront.getByLabel("Logo de " + store.name, {
        exact: true,
      });
      await logoImage.waitFor();
      assert.equal((await logoImage.boundingBox()).width, 52);
      await storefront.screenshot({ path: "qa/logo-store-desktop.png" });
      await storefront.setViewportSize({ width: 390, height: 844 });
      await storefront.waitForFunction(() => {
        const el = document.querySelector('[aria-label^="Logo de "]');
        return el?.getBoundingClientRect().width === 44;
      });
      assert.equal(
        await storefront.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
      );
      await storefront.screenshot({ path: "qa/logo-store-mobile.png" });
      await storefront.close();
      const replaceChooser = page.waitForEvent("filechooser");
      await page
        .getByRole("button", { name: "Trocar logo", exact: true })
        .click();
      await (await replaceChooser).setFiles("public/media/coffee-cover.jpg");
      await page
        .getByRole("alert")
        .filter({ hasText: "Logo salva e atualizada na vitrine." })
        .waitFor();
      logoShop = await rpc(anonymous, "public_store", {
        shop_slug: store.slug,
      });
      assert.notEqual(logoShop.logo, firstLogo);
      uploadedPaths.push(logoShop.logo);
      assert.equal(
        (await fetch(root + "/api/image?path=" + encodeURIComponent(firstLogo)))
          .status,
        404,
      );
      const otherSession = (await b.client.auth.getSession()).data.session;
      const denied = await fetch(root + "/api/logo", {
        method: "DELETE",
        headers: {
          Authorization: "Bearer " + otherSession.access_token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ storeId: store.id }),
      });
      assert.equal(denied.ok, false);
      await page
        .getByRole("button", { name: "Remover logo", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Confirmar remoção", exact: true })
        .click();
      await page
        .getByRole("alert")
        .filter({ hasText: "Logo removida." })
        .waitFor();
      assert.equal(
        (await rpc(anonymous, "public_store", { shop_slug: store.slug })).logo,
        null,
      );
      assert.equal(
        (
          await result(
            a.client
              .from("store_banners")
              .select("id")
              .eq("store_id", store.id)
              .eq("kind", "logo"),
            "logo cleanup",
          )
        ).length,
        0,
      );
      checks.push(
        "Logo upload and replacement through dashboard, responsive display beside store name, removal, old file cleanup and cross-account access denial",
      );
      await page.screenshot({ path: "qa/store-appearance-admin.png" });
      checks.push(
        "CEP lookup with fixture, separate address saving and five-colour palette through authenticated dashboard",
      );
      await page.getByText("Produtos", { exact: true }).first().click();
      await page
        .getByRole("button", { name: "Editar", exact: true })
        .first()
        .click();
      await page
        .getByRole("textbox", { name: "Nome", exact: true })
        .fill("Produto QA editado pelo painel");
      await page
        .getByRole("button", { name: "＋ Faixa de quantidade", exact: true })
        .click();
      await page
        .getByRole("textbox", { name: "Preço unitário (BRL)", exact: true })
        .fill("12");
      await page
        .getByRole("button", { name: "Salvar produto", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Salvar produto", exact: true })
        .waitFor({ state: "hidden" });
      await page
        .getByText("Produto QA editado pelo painel", { exact: true })
        .waitFor();
      await page
        .getByRole("button", { name: "Editar", exact: true })
        .first()
        .click();
      await page
        .getByRole("button", { name: "Remover faixa", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Salvar produto", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Salvar produto", exact: true })
        .waitFor({ state: "hidden" });
      await page
        .getByText("Produto QA editado pelo painel", { exact: true })
        .waitFor();
      assert.equal(
        (
          await result(
            a.client
              .from("product_quantity_prices")
              .select("id")
              .eq("store_product_id", sp.id),
            "removed price tier",
          )
        ).length,
        0,
      );
      await page.getByText("Assinatura", { exact: true }).first().click();
      await page.getByText(/Cobrança desativada durante os testes/).waitFor();
      assert.equal(
        await page
          .getByRole("button", {
            name: "Cancelar renovação ao fim do período pago",
          })
          .isDisabled(),
        true,
      );
      await page.screenshot({ path: "qa/billing-disabled.png" });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByText("Produtos", { exact: true }).first().click();
      await page
        .getByRole("button", { name: "Editar", exact: true })
        .first()
        .click();
      await page.getByRole("textbox", { name: "Nome", exact: true }).waitFor();
      await page.waitForTimeout(350); // Wait for the React Native modal fade before its visual capture.
      await page.screenshot({ path: "qa/product-editor-mobile.png" });
      await page.getByRole("button", { name: "Fechar", exact: true }).click();
      assert.equal(errors.length, 0, errors.join("\n"));
      checks.push(
        "Browser login, dashboard, categories, reports, product editing, price tier removal, disabled billing and mobile editor",
      );
    } finally {
      await browser.close();
    }
  }
  await result(
    admin.from("organization_members").insert({
      organization_id: org,
      user_id: b.id,
      role: "staff",
      permissions: ["products"],
      store_ids: [store.id],
    }),
    "temporary staff membership",
  );
  assert.equal(
    await rpc(b.client, "can_access", {
      org,
      permission: "products",
      shop: store.id,
    }),
    true,
  );
  await rpc(admin, "deactivate_account", { actor: a.id });
  for (const client of [a.client, b.client]) {
    assert.equal(
      await rpc(client, "can_access", {
        org,
        permission: "products",
        shop: store.id,
      }),
      false,
    );
    assert.equal(
      (
        await result(
          client.from("products").select("id").eq("organization_id", org),
          "deactivated access",
        )
      ).length,
      0,
    );
  }
  const preserved = await result(
    admin.from("products").select("id").eq("id", product),
    "preserved product",
  );
  assert.equal(preserved.length, 1);
  assert.ok((await a.client.rpc("reactivate_account", { actor: a.id })).error);
  const selfEnable = await a.client
    .from("profiles")
    .update({ disabled_at: null })
    .eq("id", a.id);
  assert.ok(!selfEnable.error || selfEnable.error.code === "42501");
  assert.ok(
    (
      await result(
        admin.from("profiles").select("disabled_at").eq("id", a.id).single(),
        "disabled profile",
      )
    ).disabled_at,
  );
  await rpc(admin, "reactivate_account", { actor: a.id });
  for (const client of [a.client, b.client]) {
    assert.equal(
      await rpc(client, "can_access", {
        org,
        permission: "products",
        shop: store.id,
      }),
      true,
    );
  }
  checks.push(
    "Account deactivation blocks owner and staff, preserves products, prevents self-reactivation and allows server recovery",
  );
  passed = true;
  console.log(JSON.stringify({ passed: true, checks }, null, 2));
} catch (error) {
  console.error(error.stack ?? error.message);
  process.exitCode = 1;
} finally {
  let cleanupFailed = false;
  for (const org of organizations) {
    const assets = await admin
      .from("store_banners")
      .select("path")
      .eq("organization_id", org);
    for (const asset of assets.data ?? [])
      if (!uploadedPaths.includes(asset.path)) uploadedPaths.push(asset.path);
  }
  if (uploadedPaths.length) {
    const removed = await admin.storage.from("catalogue").remove(uploadedPaths);
    if (removed.error) {
      cleanupFailed = true;
      console.error("QA uploaded file cleanup failed");
    }
  }
  for (const org of organizations) {
    for (const table of [
      "order_item_addons",
      "order_items",
      "stock_movements",
      "orders",
      "payments",
      "subscriptions",
      "product_quantity_prices",
      "store_variants",
      "store_products",
      "product_addon_groups",
      "addon_options",
      "addon_groups",
      "attribute_values",
      "product_attributes",
      "product_variants",
      "product_images",
      "products",
      "categories",
      "analytics_events",
      "store_banners",
      "store_settings",
      "stores",
      "organization_members",
      "audit_logs",
    ]) {
      const { error } = await admin
        .from(table)
        .delete()
        .eq("organization_id", org);
      if (error) {
        cleanupFailed = true;
        console.error(`QA cleanup ${table}: ${error.code}`);
      }
    }
    const { error } = await admin.from("organizations").delete().eq("id", org);
    if (error) {
      cleanupFailed = true;
      console.error(`QA organization cleanup failed: ${error.code}`);
    }
  }
  for (const client of clients) await client.auth.signOut({ scope: "local" });
  for (const id of users) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) {
      cleanupFailed = true;
      console.error(`QA user cleanup failed: ${error.code ?? error.status}`);
    }
  }
  console.log(
    cleanupFailed
      ? "A limpeza dos registros temporários precisa ser revisada."
      : "Registros temporários de teste removidos.",
  );
  if (cleanupFailed) process.exitCode = 1;
  await mkdir("qa", { recursive: true });
  await writeFile(
    "qa/supabase-results.json",
    JSON.stringify(
      {
        passed: passed && !cleanupFailed,
        checks,
        temporaryRecordsRemoved: !cleanupFailed,
      },
      null,
      2,
    ),
  );
}
