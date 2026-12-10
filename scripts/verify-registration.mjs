import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const root = process.env.TEST_URL || "http://localhost:8088";
await mkdir("qa", { recursive: true });
const browser = await chromium.launch({ headless: true });
const findings = [];
try {
  for (const width of [360, 390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(15000);
    page.setDefaultNavigationTimeout(30000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let submitted;
    await page.route("**/auth/v1/signup**", async (route) => {
      submitted = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          user: {
            id: "qa-only",
            email: "teste@example.invalid",
            identities: [],
          },
          session: null,
        }),
      });
    });
    await page.goto(root, { waitUntil: "networkidle" });
    const calls = page.getByRole("button", {
      name: /^Criar( minha vitrine)?( ↗)?$/,
    });
    assert.ok((await calls.count()) >= 2);
    await calls.first().click();
    await page.waitForURL("**/signup");
    const submit = page.getByRole("button", {
      name: "Criar conta",
      exact: true,
    });
    await page.getByRole("textbox", { name: "Nome", exact: true }).waitFor();
    assert.equal(await submit.isDisabled(), true);
    await page
      .getByRole("textbox", { name: "Nome", exact: true })
      .fill("Pessoa Teste");
    await page
      .getByRole("textbox", { name: "Email", exact: true })
      .fill("teste@example.invalid");
    await page
      .getByRole("textbox", { name: "WhatsApp", exact: true })
      .fill("(19) 99520-3113");
    await page.getByLabel("Senha", { exact: true }).fill("Teste-123456");
    assert.equal(await submit.isDisabled(), true, "City must be required");
    await page
      .getByRole("textbox", { name: "Cidade", exact: true })
      .fill("americna");
    await page
      .getByText("Nenhuma cidade encontrada. Confira a escrita.", {
        exact: true,
      })
      .waitFor();
    assert.equal(
      await submit.isDisabled(),
      true,
      "Free text must not be accepted as a city",
    );
    await page
      .getByRole("textbox", { name: "Cidade", exact: true })
      .fill("AMERICANA");
    await page
      .getByRole("button", { name: "Selecionar Americana — SP", exact: true })
      .click();
    assert.equal(await submit.isEnabled(), true, "CNPJ must be optional");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    assert.equal(overflow, false, `Signup overflow at ${width}`);
    for (const field of await page.locator("input").all()) {
      const box = await field.boundingBox();
      assert.ok(
        box && box.height <= 44 && box.width <= width,
        `Compact input at ${width}`,
      );
    }
    const button = await submit.boundingBox();
    assert.ok(button.height <= 44);
    await page.screenshot({ path: `qa/signup-${width}.png`, fullPage: true });
    await submit.click();
    await page
      .getByText("Confira seu email para confirmar a conta.", { exact: true })
      .waitFor();
    assert.deepEqual(submitted.data, {
      full_name: "Pessoa Teste",
      whatsapp: "5519995203113",
      city: "Americana",
      city_id: "3501608",
      city_state: "SP",
      cnpj: null,
    });
    assert.equal(submitted.email, "teste@example.invalid");
    assert.equal(errors.length, 0, errors.join("\n"));
    findings.push({
      width,
      passed: true,
      checks: [
        "direct signup navigation",
        "required fields",
        "optional CNPJ",
        "normalized signup payload",
        "compact controls",
        "no horizontal overflow",
      ],
    });
    await page.close();
  }
  await writeFile(
    "qa/registration-results.json",
    JSON.stringify(findings, null, 2),
  );
  console.log(JSON.stringify(findings, null, 2));
} finally {
  await browser.close();
}
