import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const root = process.env.TEST_URL || "http://localhost:8088";
await mkdir("qa", { recursive: true });
const browser = await chromium.launch({ headless: true, timeout: 20000 });
const findings = [];
try {
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 390, height: 844 },
  ]) {
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(15000);
    page.setDefaultNavigationTimeout(30000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    console.log(`Testing ${viewport.width}: landing`);
    await page.goto(root, { waitUntil: "networkidle" });
    await page
      .getByText("Seu negócio merece uma vitrine à altura.", { exact: true })
      .waitFor();
    await page.screenshot({
      path: `qa/home-${viewport.width}.png`,
      fullPage: true,
    });
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      )
    )
      throw Error(`Home overflow at ${viewport.width}`);
    console.log(`Testing ${viewport.width}: cafe`);
    await page.goto(`${root}/s/casa-do-cafe`, { waitUntil: "networkidle" });
    await page.getByTestId("food-menu").waitFor();
    await page
      .getByRole("button", {
        name: "Detalhes: Cappuccino da casa",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Adicionar →", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "Confira as opções" })
      .waitFor();
    await page.getByRole("checkbox", { name: /Aveia/ }).click();
    await page
      .getByRole("button", { name: "Adicionar →", exact: true })
      .click();
    await page.getByRole("button", { name: /Carrinho · 1/ }).click();
    await page.getByText("R$ 19,00", { exact: true }).first().waitFor();
    await page
      .getByRole("button", { name: "Simular solicitação →", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "Simulação concluída" })
      .waitFor();
    await page.screenshot({
      path: `qa/cart-${viewport.width}.png`,
      fullPage: true,
    });
    await page.getByRole("button", { name: "Fechar ×", exact: true }).click();
    await page
      .getByRole("textbox", { name: "Buscar no cardápio", exact: true })
      .fill("croissant");
    await page
      .getByRole("button", {
        name: "Detalhes: Croissant artesanal",
        exact: true,
      })
      .waitFor();
    if (
      await page
        .getByRole("button", {
          name: "Detalhes: Cappuccino da casa",
          exact: true,
        })
        .count()
    )
      throw Error("Search filter failed");
    await page
      .getByRole("textbox", { name: "Buscar no cardápio", exact: true })
      .fill("");
    await page.screenshot({
      path: `qa/menu-${viewport.width}.png`,
      fullPage: true,
    });
    console.log(`Testing ${viewport.width}: retail`);
    await page.goto(`${root}/s/atelier-urbano`, { waitUntil: "networkidle" });
    const catalogue = page.getByTestId("catalogue-product");
    await catalogue.first().waitFor();
    const firstCard = await catalogue.nth(0).boundingBox();
    const secondCard = await catalogue.nth(1).boundingBox();
    if (Math.abs(firstCard.y - secondCard.y) > 2)
      throw Error("Catalogue must display multiple columns");
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 2,
      )
    )
      throw Error("Storefront overflow");
    await page.screenshot({
      path: `qa/catalogue-${viewport.width}.png`,
      fullPage: true,
    });
    await page
      .getByRole("button", {
        name: "Detalhes: Camiseta essencial",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Adicionar →", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "Selecione uma variação" })
      .waitFor();
    await page.getByRole("button", { name: "Branca / M", exact: true }).click();
    await page
      .getByRole("button", { name: "Adicionar →", exact: true })
      .click();
    findings.push({
      viewport,
      errors,
      checks: [
        "landing",
        "responsive width",
        "required add-on",
        "basket price",
        "demo isolation",
        "search",
        "required variant",
      ],
    });
    if (errors.length) throw Error(errors.join("\n"));
    await page.close();
  }
  await writeFile("qa/browser-results.json", JSON.stringify(findings, null, 2));
  console.log(JSON.stringify(findings, null, 2));
} finally {
  await browser.close();
}
