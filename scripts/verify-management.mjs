import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({ headless: true });
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(12000);
    const owner = "71000000-0000-0000-0000-000000000001",
      orgId = "71000000-0000-0000-0000-000000000002";
    const org = {
      id: orgId,
      owner_id: owner,
      name: "Empresa de teste",
      plan_id: "business",
    };
    const shops = [
      {
        id: "71000000-0000-0000-0000-000000000003",
        organization_id: orgId,
        name: "Loja Centro",
        slug: "loja-centro",
        segment: "retail",
        whatsapp: "5519999999999",
        published: true,
        blocked: false,
        description: "",
        address: "",
        primary_color: "#1765f3",
        store_settings: {},
      },
      {
        id: "71000000-0000-0000-0000-000000000004",
        organization_id: orgId,
        name: "Café Jardim",
        slug: "cafe-jardim",
        segment: "food",
        whatsapp: "5519999999999",
        published: false,
        blocked: false,
        description: "",
        address: "",
        store_settings: {},
      },
    ];
    const members = [
      {
        id: "owner",
        organization_id: orgId,
        user_id: owner,
        email: "owner@example.invalid",
        role: "owner",
        permissions: [],
        active: true,
      },
      {
        id: "staff",
        organization_id: orgId,
        user_id: "71000000-0000-0000-0000-000000000005",
        email: "equipe@example.invalid",
        role: "staff",
        permissions: ["orders"],
        active: true,
      },
      {
        id: "missing",
        organization_id: orgId,
        user_id: "71000000-0000-0000-0000-000000000006",
        email: null,
        role: "staff",
        permissions: [],
        active: true,
      },
    ];
    const user = {
      id: owner,
      email: "owner@example.invalid",
      aud: "authenticated",
      role: "authenticated",
      user_metadata: {},
    };
    const token =
      Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString(
        "base64url",
      ) +
      "." +
      Buffer.from(
        JSON.stringify({
          sub: owner,
          role: "authenticated",
          exp: Math.floor(Date.now() / 1000) + 3600,
        }),
      ).toString("base64url") +
      ".signature";
    await page.addInitScript(
      ({ token, user }) =>
        localStorage.setItem(
          "sb-kkuktbgshztlcujbgucv-auth-token",
          JSON.stringify({
            access_token: token,
            refresh_token: "test-only",
            expires_at: Math.floor(Date.now() / 1000) + 3600,
            token_type: "bearer",
            user,
          }),
        ),
      { token, user },
    );
    await page.route("**/auth/v1/**", (r) => r.fulfill({ json: user }));
    await page.route("**/rest/v1/**", async (r) => {
      const u = new URL(r.request().url());
      const table = u.pathname.split("/").pop();
      let result = [];
      if (table === "organizations") result = [org];
      if (table === "stores") result = shops;
      if (table === "plans")
        result = [
          {
            id: "business",
            name: "Business",
            stores_limit: 5,
            products_limit: 1000,
            storage_bytes: 5368709120,
          },
        ];
      if (table === "organization_members") result = members;
      if (table === "is_platform_admin") result = false;
      if (table === "set_member_active") {
        const body = r.request().postDataJSON();
        members.find((m) => m.user_id === body.member_user).active =
          body.enabled;
        result = null;
      }
      await r.fulfill({ json: result });
    });
    await page.route("**/api/billing", (r) =>
      r.fulfill({ json: { enabled: false } }),
    );
    await page.route("**/api/team?*", (r) => r.fulfill({ json: { members } }));
    await page.route("**/api/stores", async (r) => {
      const data = r.request().postDataJSON();
      shops.find((s) => s.id === data.storeId).published = data.published;
      await r.fulfill({ json: { ok: true } });
    });
    await page.goto("http://127.0.0.1:8088/dashboard", {
      waitUntil: "networkidle",
    });
    await page.getByText("Lojas", { exact: true }).first().click();
    assert.equal(
      await page
        .getByRole("textbox", { name: "Nome da loja", exact: true })
        .count(),
      0,
    );
    await page.getByText("Loja Centro", { exact: true }).waitFor();
    await page
      .getByRole("button", { name: "Desativar loja", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Confirmar desativação", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "Loja desativada" })
      .waitFor();
    assert.equal(shops[0].published, false);
    await page
      .getByRole("button", { name: "Ativar loja", exact: true })
      .first()
      .click();
    await page
      .getByRole("button", { name: "Confirmar ativação", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "Loja ativada." })
      .waitFor();
    assert.equal(shops[0].published, true);
    await mkdir("qa", { recursive: true });
    await page.screenshot({ path: "qa/stores-list-" + width + ".png" });
    await page
      .getByRole("button", { name: "Editar loja", exact: true })
      .first()
      .click();
    await page
      .getByRole("textbox", { name: "Nome da loja", exact: true })
      .waitFor();
    assert.equal(
      await page
        .getByRole("textbox", { name: "Nome da loja", exact: true })
        .inputValue(),
      "Loja Centro",
    );
    await page
      .getByRole("button", { name: "← Voltar para lojas", exact: true })
      .click();
    await page.getByRole("button", { name: /Nova loja/ }).click();
    assert.equal(
      await page
        .getByRole("textbox", { name: "Nome da loja", exact: true })
        .inputValue(),
      "",
    );
    await page.getByText("Equipe", { exact: true }).first().click();
    await page.getByText("equipe@example.invalid", { exact: true }).waitFor();
    await page
      .getByRole("button", { name: "Inativar acesso", exact: true })
      .first()
      .click();
    await page
      .getByRole("button", { name: "Confirmar inativação", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Reativar acesso", exact: true })
      .waitFor();
    assert.equal(members[1].active, false);
    await page
      .getByRole("button", { name: "Reativar acesso", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Confirmar reativação", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "Acesso reativado." })
      .waitFor();
    assert.equal(members[1].active, true);
    await page.getByText("Email não disponível", { exact: true }).waitFor();
    assert.equal(
      await page
        .getByRole("button", { name: "Inativar acesso", exact: true })
        .count(),
      2,
    );
    await page.screenshot({ path: "qa/team-list-" + width + ".png" });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 2,
      ),
      false,
    );
    console.log(
      width +
        ": lista, edição, nova loja, desativação, emails e acesso da equipe OK (dados simulados)",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
